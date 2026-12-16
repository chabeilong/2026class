/**
 * 独立视角复核补测：场景全部来自规则文档，而不是现有实现或现有测试。
 *
 * 重点覆盖三类最容易被漏掉的边界：
 * 1. 同型但长度不同 / 主点数完全相等时能不能压；
 * 2. A 作 1 时顺子的主点数口径；
 * 3. 过牌计数必须被「中间有人出牌」重置，而不是累计两次。
 */
const assert = require('node:assert/strict');
const test = require('node:test');

const blackjack = require('../dist/blackjack/game.js');
const doudizhuPatterns = require('../dist/doudizhu/patterns.js');
const runningFastEngine = require('../dist/running-fast/engine.js');
const runningFastPatterns = require('../dist/running-fast/patterns.js');

const card = (rank, suit = 'spade') => ({ id: `${rank}-${suit}`, rank, suit });
const joker = (rank) => ({ id: rank, rank, suit: 'joker' });

const straight = (ranks, suit = 'spade') => ranks.map((rank) => card(rank, suit));

test('跑得快：主点数相等不能压，长度不同不能压', () => {
  const pairFiveA = runningFastPatterns.identifyPattern([card('5', 'spade'), card('5', 'heart')]);
  const pairFiveB = runningFastPatterns.identifyPattern([card('5', 'diamond'), card('5', 'club')]);
  assert.ok(pairFiveA && pairFiveB);
  assert.equal(
    runningFastPatterns.comparePatterns(pairFiveA, pairFiveB),
    0,
    '等点数应判为平手，不能算「更大」',
  );

  const straightFive = runningFastPatterns.identifyPattern(straight(['3', '4', '5', '6', '7']));
  const straightSix = runningFastPatterns.identifyPattern(
    straight(['3', '4', '5', '6', '7', '8'], 'heart'),
  );
  assert.ok(straightFive && straightSix);
  assert.ok(
    runningFastPatterns.comparePatterns(straightSix, straightFive) <= 0,
    '6 张顺子不能压 5 张顺子',
  );

  const bomb = runningFastPatterns.identifyPattern([
    card('3', 'spade'),
    card('3', 'heart'),
    card('3', 'diamond'),
    card('3', 'club'),
  ]);
  assert.ok(bomb);
  assert.ok(runningFastPatterns.comparePatterns(bomb, straightFive) > 0, '炸弹压顺子');
  assert.ok(runningFastPatterns.comparePatterns(straightFive, bomb) <= 0, '顺子不能压炸弹');
});

test('跑得快：A2345 的主点数不能用 A 的 14 计算', () => {
  const wheel = runningFastPatterns.identifyPattern([
    card('A'),
    card('2', 'heart'),
    card('3', 'club'),
    card('4', 'diamond'),
    card('5', 'spade'),
  ]);
  const fiveHigh = runningFastPatterns.identifyPattern(
    straight(['3', '4', '5', '6', '7'], 'heart'),
  );
  assert.ok(wheel && fiveHigh, 'A2345 必须被识别为合法顺子');
  assert.equal(wheel.mainRank, 5, 'A2345 应按 5 作为主点数');
  assert.ok(
    runningFastPatterns.comparePatterns(wheel, fiveHigh) <= 0,
    'A2345 不能压 34567，否则 A 被当成了 14',
  );
});

test('跑得快：中间有人出牌必须重置过牌计数', () => {
  const state = runningFastEngine.startGame('rf-pass-count', () => 0.42);
  const lead = state.currentSeat;
  const next = (lead + 1) % 3;
  const third = (lead + 2) % 3;

  const leadCard = state.players[lead].hand[0];
  assert.ok(leadCard);
  assert.equal(runningFastEngine.playCards(state, lead, [leadCard.id]).ok, true);

  assert.equal(runningFastEngine.passTurn(state, next).ok, true);
  assert.equal(state.passCount, 1, '一家过牌后计数为 1');
  assert.ok(state.lastPlay !== null, '一家过牌不应清空上家牌型');

  const secondCard = state.players[third].hand[0];
  assert.ok(secondCard);
  const played = runningFastEngine.playCards(state, third, [secondCard.id]).ok;
  if (!played) {
    // 首手牌压不过时跳过本 seed 的后续断言，但仍验证计数未累计
    assert.equal(state.passCount, 1);
    return;
  }
  assert.equal(state.passCount, 0, '中间有人出牌后过牌计数必须归零');
  assert.ok(state.lastPlay !== null);

  assert.equal(runningFastEngine.passTurn(state, lead).ok, true);
  assert.equal(runningFastEngine.passTurn(state, next).ok, true);
  assert.equal(state.lastPlay, null, '连续两家过牌后上家牌型清空');
  assert.equal(state.currentSeat, third, '自由出牌权应回到最后出牌的人');
});

test('斗地主：长度不同或牌型不同一律不能压', () => {
  const straightFive = doudizhuPatterns.identifyPattern(straight(['3', '4', '5', '6', '7']));
  const straightSix = doudizhuPatterns.identifyPattern(
    straight(['3', '4', '5', '6', '7', '8'], 'heart'),
  );
  assert.ok(straightFive && straightSix);
  assert.ok(doudizhuPatterns.comparePatterns(straightSix, straightFive) <= 0);

  const pairs = [
    card('3', 'spade'),
    card('3', 'heart'),
    card('4', 'spade'),
    card('4', 'heart'),
    card('5', 'spade'),
    card('5', 'heart'),
  ];
  const doubleStraight3 = doudizhuPatterns.identifyPattern(pairs);
  const doubleStraight4 = doudizhuPatterns.identifyPattern([
    ...pairs,
    card('6', 'spade'),
    card('6', 'heart'),
  ]);
  assert.ok(doubleStraight3 && doubleStraight4);
  assert.ok(doudizhuPatterns.comparePatterns(doubleStraight4, doubleStraight3) <= 0);

  const rocket = doudizhuPatterns.identifyPattern([joker('small-joker'), joker('big-joker')]);
  const bomb = doudizhuPatterns.identifyPattern([
    card('2', 'spade'),
    card('2', 'heart'),
    card('2', 'diamond'),
    card('2', 'club'),
  ]);
  assert.ok(rocket && bomb);
  assert.ok(doudizhuPatterns.comparePatterns(rocket, bomb) > 0, '王炸压 2222');
  assert.ok(doudizhuPatterns.comparePatterns(bomb, rocket) <= 0, '2222 不能压王炸');
});

test('斗地主：飞机带单的翅膀约束', () => {
  const body = [
    card('3', 'spade'),
    card('3', 'heart'),
    card('3', 'diamond'),
    card('4', 'spade'),
    card('4', 'heart'),
    card('4', 'diamond'),
  ];

  const withJokers = doudizhuPatterns.identifyPattern([
    ...body,
    joker('small-joker'),
    joker('big-joker'),
  ]);
  assert.ok(withJokers, '文档允许翅膀包含大小王');
  assert.equal(withJokers.type, 'plane-single');

  // 翅膀正好是相邻三张时，应优先识别成更长的飞机，而不是「三带」
  const adjacentTriple = doudizhuPatterns.identifyPattern([
    ...body,
    card('5', 'spade'),
    card('5', 'heart'),
    card('5', 'club'),
  ]);
  assert.ok(adjacentTriple);
  assert.equal(adjacentTriple.type, 'plane', '333444555 应识别为三组飞机');
  assert.equal(adjacentTriple.length, 9);

  // 不连续的三张同点无法构成飞机主体，也不能当飞机翅膀
  const withTriple = doudizhuPatterns.identifyPattern([
    ...body,
    card('7', 'spade'),
    card('7', 'heart'),
    card('7', 'club'),
  ]);
  assert.equal(withTriple, null, '翅膀每个点数最多 2 张，3 张同点不合法');
});

test('21 点：同一回合双方都爆牌按平局结算', () => {
  const state = {
    id: 'bj-both-bust',
    deck: [card('K'), card('Q')],
    playerCards: [card('10'), card('9')],
    dealerCards: [card('10', 'heart'), card('9', 'heart')],
    phase: 'playing',
    round: 1,
    canBonusDraw: false,
    canRedraw: false,
    outcome: null,
    createdAt: Date.now(),
    finishedAt: null,
    recorded: false,
  };

  blackjack.nextRound(state);

  assert.equal(state.phase, 'finished');
  assert.equal(state.outcome, 'draw', '双方同时爆牌应为平局');
  assert.equal(state.dealerCards.length, 3, '玩家先爆牌时庄家仍抽完本回合这张牌');
  assert.equal(state.deck.length, 0);
});

test('跑得快：2 可以进顺子，但不能进连对', () => {
  const withTwoStraight = runningFastPatterns.identifyPattern([
    card('A'),
    card('2', 'heart'),
    card('3', 'club'),
    card('4', 'diamond'),
    card('5', 'spade'),
  ]);
  assert.ok(withTwoStraight, '2 允许出现在顺子中');

  const pairWithTwo = runningFastPatterns.identifyPattern([
    card('2', 'spade'),
    card('2', 'heart'),
    card('3', 'spade'),
    card('3', 'heart'),
    card('4', 'spade'),
    card('4', 'heart'),
  ]);
  assert.equal(pairWithTwo, null, '连对不能包含 2');
});

test('21 点：牌堆只剩 2 张仍可完成一回合，剩 1 张则结算', () => {
  const state = {
    id: 'bj-deck-edge',
    deck: [card('5'), card('6')],
    playerCards: [card('10')],
    dealerCards: [card('9', 'heart')],
    phase: 'playing',
    round: 1,
    canBonusDraw: false,
    canRedraw: false,
    outcome: null,
    createdAt: Date.now(),
    finishedAt: null,
    recorded: false,
  };

  blackjack.nextRound(state);
  assert.equal(state.round, 2, '剩 2 张时仍应完成一回合');
  assert.equal(state.deck.length, 0);
  assert.equal(state.phase, 'finished', '牌堆不足 2 张后必须结算');
  assert.ok(state.outcome);
});

test('21 点：弃牌重抽不会消耗加抽机会', () => {
  const state = blackjack.createGame('bj-redraw-then-bonus', () => 0.42);

  blackjack.redraw(state);
  assert.equal(state.canRedraw, false);
  assert.equal(state.canBonusDraw, true, '重抽只消耗重抽机会');
  assert.equal(state.playerCards.length, 1);

  blackjack.bonusDraw(state);
  assert.equal(state.canBonusDraw, false);
  assert.equal(state.playerCards.length, 2);
  assert.equal(state.round, 1, '加抽不推进回合');
});
