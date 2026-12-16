/**
 * 不变量测试：不关心某一步的具体结果，只关心「无论怎么随机，某些事实永远成立」。
 *
 * 用可注入的随机源（引擎的 startGame/createGame 第二个参数）固定种子，
 * 使随机场景可复现——这是排序、发牌、收敛这类 AIGC 高频出错的区域最划算的检查方式。
 */
const assert = require('node:assert/strict');
const test = require('node:test');

const { createDeck, shuffle } = require('../dist/common/cards/deck.js');
const blackjack = require('../dist/blackjack/game.js');
const doudizhu = require('../dist/doudizhu/engine.js');
const doudizhuPatterns = require('../dist/doudizhu/patterns.js');
const runningFast = require('../dist/running-fast/engine.js');
const runningFastPatterns = require('../dist/running-fast/patterns.js');

const SEEDS = 120;
const MAX_STEPS = 800;

/** 线性同余伪随机：同一 seed 必须产生同一副牌，便于复现已发现的缺陷 */
const seededRandom = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
};

const ids = (cards) => cards.map((card) => card.id);

const assertUnique = (cards, label) => {
  const list = ids(cards);
  assert.equal(new Set(list).size, list.length, `${label} 出现重复牌`);
};

test('洗牌只改变顺序，不增减也不伪造牌', () => {
  const original = createDeck();
  assert.equal(original.length, 52);
  assertUnique(original, '标准牌堆');

  const expected = ids(original).sort();
  for (let seed = 1; seed <= SEEDS; seed += 1) {
    const shuffled = shuffle(original, seededRandom(seed));
    assert.equal(shuffled.length, 52, `seed ${seed} 洗牌后张数变化`);
    assert.deepEqual(ids(shuffled).sort(), expected, `seed ${seed} 洗牌后牌面集合变化`);
  }

  assert.deepEqual(ids(createDeck()).sort(), expected, 'createDeck 不应被之前的洗牌污染');
});

test('斗地主发牌守恒：54 张不重不漏，17 / 17 / 17 + 3 底牌', () => {
  for (let seed = 1; seed <= SEEDS; seed += 1) {
    const state = doudizhu.startGame(`dd-${seed}`, seededRandom(seed));
    const dealt = [...state.players.flatMap((player) => player.hand), ...state.bottomCards];

    assert.equal(dealt.length, 54, `seed ${seed} 发牌总数不对`);
    assertUnique(dealt, `seed ${seed} 斗地主发牌`);
    for (const player of state.players) {
      assert.equal(player.hand.length, 17, `seed ${seed} 起手应为 17 张`);
    }
    assert.equal(state.bottomCards.length, 3);
    assert.equal(state.phase, 'bidding');
  }
});

test('斗地主叫 3 分必成地主：底牌并入且总数不变', () => {
  for (let seed = 1; seed <= SEEDS; seed += 1) {
    const state = doudizhu.startGame(`dd-bid-${seed}`, seededRandom(seed));
    while (state.phase === 'bidding') {
      const result = doudizhu.bid(state, state.currentSeat, 3);
      assert.equal(result.ok, true, `seed ${seed} 叫 3 分应合法：${result.reason}`);
    }

    assert.equal(state.phase, 'playing', `seed ${seed} 叫 3 分后应进入出牌阶段`);
    assert.ok(state.landlordSeat !== null);

    const landlord = state.players[state.landlordSeat];
    assert.ok(landlord);
    assert.equal(landlord.hand.length, 20, `seed ${seed} 地主应为 17 + 3 张`);

    const after = state.players.flatMap((player) => player.hand);
    assert.equal(after.length, 54, `seed ${seed} 定庄后牌数不应变化`);
    assertUnique(after, `seed ${seed} 定庄后手牌`);
  }
});

test('跑得快发牌守恒：48 张不重不漏，方块 3 持有者先出', () => {
  for (let seed = 1; seed <= SEEDS; seed += 1) {
    const state = runningFast.startGame(`rf-${seed}`, seededRandom(seed));
    const dealt = state.players.flatMap((player) => player.hand);

    assert.equal(dealt.length, 48, `seed ${seed} 发牌总数不对`);
    assertUnique(dealt, `seed ${seed} 跑得快发牌`);
    for (const player of state.players) {
      assert.equal(player.hand.length, 16);
    }

    const holder = state.players.find((player) =>
      player.hand.some((card) => card.id === '3-diamond'),
    );
    // D-04 修复后：方块 3 若落入被移出的 4 张，会与手牌互换，因此它必定在场
    assert.ok(holder, `seed ${seed} 方块 3 必须始终发到某一家`);
    assert.equal(state.currentSeat, holder.seat, `seed ${seed} 应由方块 3 持有者先出`);
  }
});

test('21 点整局守恒：每一张牌要么在手上、要么在牌堆，且必然收敛', () => {
  for (let seed = 1; seed <= SEEDS; seed += 1) {
    const state = blackjack.createGame(`bj-${seed}`, seededRandom(seed));
    let steps = 0;

    while (state.phase === 'playing' && steps < 40) {
      blackjack.nextRound(state);
      steps += 1;
      if (state.phase === 'playing') {
        const snapshot = blackjack.toSnapshot(state);
        assert.equal(
          snapshot.playerCards.length + snapshot.dealerCards.length + snapshot.remainingCards,
          52,
          `seed ${seed} 第 ${steps} 步牌数不守恒`,
        );
      }
    }

    assert.equal(state.phase, 'finished', `seed ${seed} 应在 40 步内结束`);
    const snapshot = blackjack.toSnapshot(state);
    assert.ok(snapshot.outcome, `seed ${seed} 终局必须有胜负`);
    assert.equal(
      snapshot.playerCards.length + snapshot.dealerCards.length,
      52 - snapshot.remainingCards,
    );
    assertUnique([...snapshot.playerCards, ...snapshot.dealerCards], `seed ${seed} 已发牌`);
  }
});

test('跑得快整局收敛：本机按枚举出牌，800 步内必分胜负', () => {
  for (let seed = 1; seed <= SEEDS; seed += 1) {
    const state = runningFast.startGame(`rf-play-${seed}`, seededRandom(seed));
    let steps = 0;

    while (state.phase === 'playing' && steps < MAX_STEPS) {
      steps += 1;
      const human = state.players[0];
      assert.ok(human);

      if (state.currentSeat !== 0) {
        runningFast.runComputerTurns(state);
        continue;
      }

      const candidates = runningFastPatterns.enumeratePlays(human.hand, state.lastPlay);
      const pick = candidates[0];
      const result = pick
        ? runningFast.playCards(
            state,
            0,
            pick.cards.map((card) => card.id),
          )
        : runningFast.passTurn(state, 0);
      assert.equal(result.ok, true, `seed ${seed} 第 ${steps} 步本机操作应合法：${result.reason}`);
    }

    assert.equal(state.phase, 'finished', `seed ${seed} 应在 ${MAX_STEPS} 步内结束`);
    assert.ok(state.winnerSeat !== null, `seed ${seed} 终局必须有赢家`);
    const winner = state.players[state.winnerSeat];
    assert.ok(winner);
    assert.equal(winner.hand.length, 0, `seed ${seed} 赢家手牌必须为空`);
  }
});

test('斗地主整局收敛：本机按枚举出牌，800 步内必分胜负', () => {
  for (let seed = 1; seed <= SEEDS; seed += 1) {
    const state = doudizhu.startGame(`dd-play-${seed}`, seededRandom(seed));
    let steps = 0;

    while (state.phase === 'bidding') {
      const result = doudizhu.bid(state, state.currentSeat, 3);
      assert.equal(result.ok, true, `seed ${seed} 叫分失败：${result.reason}`);
    }

    while (state.phase === 'playing' && steps < MAX_STEPS) {
      steps += 1;
      const human = state.players[0];
      assert.ok(human);

      if (state.currentSeat !== 0) {
        doudizhu.runComputerTurns(state);
        continue;
      }

      const pick =
        state.lastPlay === null
          ? doudizhuPatterns.chooseLeadPattern(human.hand)
          : (doudizhuPatterns.enumeratePlays(human.hand, state.lastPlay)[0] ?? null);

      const result = pick
        ? doudizhu.playCards(
            state,
            0,
            pick.cards.map((card) => card.id),
          )
        : doudizhu.passTurn(state, 0);
      assert.equal(result.ok, true, `seed ${seed} 第 ${steps} 步本机操作应合法：${result.reason}`);
    }

    assert.equal(state.phase, 'finished', `seed ${seed} 应在 ${MAX_STEPS} 步内结束`);
    assert.ok(state.winnerSeat !== null, `seed ${seed} 终局必须有赢家`);
    const winner = state.players[state.winnerSeat];
    assert.ok(winner);
    assert.equal(winner.hand.length, 0, `seed ${seed} 赢家手牌必须为空`);
  }
});
