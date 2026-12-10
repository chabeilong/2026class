const test = require('node:test');
const assert = require('node:assert/strict');

const { handValue, compareHands } = require('../dist/blackjack/rules.js');
const {
  createGame,
  bonusDraw,
  nextRound,
  redraw,
  toSnapshot,
} = require('../dist/blackjack/game.js');

const card = (rank, suit = 'spade') => ({ id: `${rank}-${suit}`, rank, suit });

const makeState = (playerCards, dealerCards, deck = [], overrides = {}) => ({
  id: 'test-game',
  deck,
  playerCards,
  dealerCards,
  phase: 'playing',
  round: 1,
  canBonusDraw: true,
  canRedraw: true,
  outcome: null,
  createdAt: Date.now(),
  finishedAt: null,
  recorded: false,
  ...overrides,
});

test('A 自动在 11 和 1 之间切换', () => {
  assert.deepEqual(handValue([card('A'), card('K')]), { total: 21, soft: true });
  assert.deepEqual(handValue([card('A'), card('A'), card('9')]), { total: 21, soft: true });
  assert.deepEqual(handValue([card('A'), card('6'), card('10')]), { total: 17, soft: false });
  assert.deepEqual(handValue([card('A'), card('A'), card('A'), card('8')]), {
    total: 21,
    soft: true,
  });
});

test('爆牌、双方爆牌和点数比较', () => {
  assert.equal(compareHands([card('10'), card('9'), card('5')], [card('10'), card('7')]), 'lose');
  assert.equal(compareHands([card('10'), card('9')], [card('10'), card('6'), card('9')]), 'win');
  assert.equal(
    compareHands([card('10'), card('9'), card('5')], [card('10'), card('8'), card('5')]),
    'draw',
  );
  assert.equal(compareHands([card('10'), card('9')], [card('9'), card('K')]), 'draw');
  assert.equal(compareHands([card('10'), card('8')], [card('9'), card('8')]), 'win');
});

test('开局双方各发一张牌，牌堆剩余 50 张', () => {
  const state = createGame('new-game', () => 0.42);
  assert.equal(state.playerCards.length, 1);
  assert.equal(state.dealerCards.length, 1);
  assert.equal(state.deck.length, 50);
  assert.equal(state.round, 1);
  assert.equal(state.canBonusDraw, true);
  assert.equal(state.canRedraw, true);
});

test('第一回合可以额外加抽一张，整局仅一次', () => {
  const state = makeState([card('10')], [card('9')], [card('5'), card('2'), card('3')]);
  bonusDraw(state);
  assert.equal(state.playerCards.length, 2);
  assert.equal(state.canBonusDraw, false);
  assert.equal(state.phase, 'playing');
  assert.equal(state.round, 1);
  assert.throws(() => bonusDraw(state), /加抽机会已用完/);
});

test('加抽后超过 21 点立即判负', () => {
  const state = makeState([card('10'), card('9')], [card('9')], [card('5'), card('2'), card('3')]);
  bonusDraw(state);
  assert.equal(handValue(state.playerCards).total, 22);
  assert.equal(state.phase, 'finished');
  assert.equal(state.outcome, 'lose');
});

test('进入下一回合时双方各抽一张', () => {
  const state = makeState([card('10')], [card('9')], [card('5'), card('7'), card('8'), card('9')]);
  nextRound(state);
  assert.equal(state.round, 2);
  assert.equal(state.playerCards.length, 2);
  assert.equal(state.dealerCards.length, 2);
  assert.equal(handValue(state.playerCards).total, 19);
  assert.equal(handValue(state.dealerCards).total, 17);
  assert.equal(state.phase, 'playing');
  assert.equal(state.canBonusDraw, false);
});

test('回合抽牌后玩家爆牌判负', () => {
  const state = makeState([card('10'), card('9')], [card('9')], [card('2'), card('5')]);
  nextRound(state);
  assert.equal(handValue(state.playerCards).total, 24);
  assert.equal(state.phase, 'finished');
  assert.equal(state.outcome, 'lose');
});

test('回合抽牌后庄家爆牌判胜', () => {
  const state = makeState([card('10'), card('5')], [card('10'), card('9')], [card('5'), card('2')]);
  nextRound(state);
  assert.equal(handValue(state.dealerCards).total, 24);
  assert.equal(state.phase, 'finished');
  assert.equal(state.outcome, 'win');
});

test('牌堆不足以再开一回合时按点数结算', () => {
  const state = makeState([card('10'), card('4')], [card('10'), card('2')], [card('2'), card('3')]);
  nextRound(state);
  assert.equal(state.phase, 'finished');
  assert.equal(state.outcome, 'win');
});

test('弃牌重抽会弃掉整手牌并重新抽一张', () => {
  const state = makeState(
    [card('10'), card('9')],
    [card('10'), card('7')],
    [card('2'), card('3'), card('8')],
  );
  redraw(state);
  assert.deepEqual(
    state.playerCards.map((item) => item.id),
    ['8-spade'],
  );
  assert.equal(handValue(state.playerCards).total, 8);
  assert.equal(state.canRedraw, false);
  assert.equal(state.phase, 'playing');
  assert.throws(() => redraw(state), /已经使用过弃牌重抽/);
});

test('对局结束后不能再抽牌或弃牌重抽', () => {
  const state = makeState([card('10'), card('9')], [card('9')], [card('2'), card('5')]);
  nextRound(state);
  assert.equal(state.phase, 'finished');
  assert.throws(() => nextRound(state), /对局已结束/);
  assert.throws(() => redraw(state), /对局已结束/);
});

test('快照显示回合、加抽和弃牌状态，且不隐藏庄家牌', () => {
  const state = makeState([card('10')], [card('9')]);
  const snapshot = toSnapshot(state);
  assert.equal(snapshot.round, 1);
  assert.equal(snapshot.canBonusDraw, true);
  assert.equal(snapshot.canRedraw, true);
  assert.equal(snapshot.dealerCards.length, 1);
  assert.equal(snapshot.dealerHiddenCount, 0);
});
