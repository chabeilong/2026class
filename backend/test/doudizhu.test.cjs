const test = require('node:test');
const assert = require('node:assert/strict');

const {
  identifyPattern,
  comparePatterns,
  enumeratePlays,
  chooseLeadPattern,
} = require('../dist/doudizhu/patterns.js');
const {
  startGame,
  bid,
  playCards,
  passTurn,
  runComputerTurns,
  toSnapshot,
} = require('../dist/doudizhu/engine.js');
const { createDoudizhuDeck, doudizhuRankValue } = require('../dist/doudizhu/deck.js');

const SUITS = ['spade', 'heart', 'club', 'diamond'];

function card(rank, suit) {
  if (rank === 'small-joker' || rank === 'big-joker') {
    return { id: rank, rank, suit: 'joker' };
  }
  return { id: `${rank}-${suit}`, rank, suit };
}

/** 按出现次数自动分配花色，避免同一张牌重复。 */
function cards(ranks) {
  const used = new Map();
  return ranks.map((rank) => {
    if (rank === 'small-joker' || rank === 'big-joker') return card(rank);
    const index = used.get(rank) ?? 0;
    used.set(rank, index + 1);
    return card(rank, SUITS[index % SUITS.length]);
  });
}

const patternOf = (ranks) => identifyPattern(cards(ranks));

test('牌堆为 54 张，点数顺序 2 大于 A、小于大小王', () => {
  const deck = createDoudizhuDeck();
  assert.equal(deck.length, 54);
  assert.equal(new Set(deck.map((item) => item.id)).size, 54);
  assert.ok(doudizhuRankValue('2') > doudizhuRankValue('A'));
  assert.ok(doudizhuRankValue('small-joker') > doudizhuRankValue('2'));
  assert.ok(doudizhuRankValue('big-joker') > doudizhuRankValue('small-joker'));
});

test('识别单张、对子、三张、三带一、三带二、炸弹与王炸', () => {
  assert.equal(patternOf(['9']).type, 'single');
  assert.equal(patternOf(['9', '9']).type, 'pair');
  assert.equal(patternOf(['9', '9', '9']).type, 'triple');
  assert.equal(patternOf(['9', '9', '9', '3']).type, 'triple-single');
  assert.equal(patternOf(['9', '9', '9', '3', '3']).type, 'triple-pair');
  assert.equal(patternOf(['9', '9', '9', '9']).type, 'bomb');
  assert.equal(patternOf(['small-joker', 'big-joker']).type, 'rocket');
  assert.equal(identifyPattern([]), null);
});

test('识别顺子、连对与飞机（含带单、带对）', () => {
  assert.equal(patternOf(['3', '4', '5', '6', '7']).type, 'straight');
  assert.equal(patternOf(['3', '3', '4', '4', '5', '5']).type, 'double-straight');
  assert.equal(patternOf(['3', '3', '3', '4', '4', '4']).type, 'plane');
  assert.equal(patternOf(['3', '3', '3', '4', '4', '4', '5', '6']).type, 'plane-single');
  assert.equal(patternOf(['3', '3', '3', '4', '4', '4', '5', '5', '6', '6']).type, 'plane-pair');

  // 2 与大小王不能进入顺子/连对/飞机主体；但飞机带单的翅膀允许任意单牌
  assert.equal(patternOf(['2', '3', '4', '5', '6']), null);
  assert.equal(patternOf(['A', '2', '3', '4', '5']), null);
  assert.equal(
    patternOf(['3', '3', '3', '4', '4', '4', 'small-joker', 'big-joker']).type,
    'plane-single',
  );
});

test('炸弹压普通牌型，王炸最大，不同长度不可比较', () => {
  const bomb = patternOf(['8', '8', '8', '8']);
  const straight = patternOf(['3', '4', '5', '6', '7']);
  const rocket = patternOf(['small-joker', 'big-joker']);

  assert.ok(comparePatterns(bomb, straight) > 0);
  assert.ok(comparePatterns(straight, bomb) < 0);
  assert.ok(comparePatterns(rocket, bomb) > 0);
  assert.ok(comparePatterns(patternOf(['4', '5', '6', '7', '8']), straight) > 0);
  assert.ok(comparePatterns(patternOf(['4', '5', '6', '7', '8', '9']), straight) < 0);
  assert.ok(comparePatterns(patternOf(['9', '9']), straight) < 0);
});

test('开局每人 17 张、底牌 3 张，叫分阶段底牌不可见', () => {
  const state = startGame('test-game', () => 0.42);
  assert.equal(state.phase, 'bidding');
  assert.equal(state.players.length, 3);
  for (const player of state.players) assert.equal(player.hand.length, 17);
  assert.equal(state.bottomCards.length, 3);
  assert.equal(
    state.players[0].hand.length + state.players[1].hand.length + state.players[2].hand.length + 3,
    54,
  );

  const snapshot = toSnapshot(state);
  assert.equal(snapshot.bottomCards, null);
  assert.equal(snapshot.players[0].hand.length, 17);
  assert.equal(snapshot.players[1].hand, null);
});

test('叫分必须递增，叫到 3 分立即成为地主并获得底牌', () => {
  const state = startGame('test-game', () => 0.1);
  state.currentSeat = 0;

  assert.ok(bid(state, 0, 1).ok);
  assert.equal(state.currentSeat, 1);
  assert.equal(bid(state, 1, 1).code, 'INVALID_BID');
  assert.ok(bid(state, 1, 2).ok);
  assert.ok(bid(state, 2, 0).ok);

  assert.equal(state.phase, 'playing');
  assert.equal(state.landlordSeat, 1);
  assert.equal(state.players[1].hand.length, 20);
  assert.equal(state.currentSeat, 1);
});

test('叫到 3 分直接结束叫分，三家不叫时本机以 1 分成为地主', () => {
  const direct = startGame('test-game', () => 0.1);
  direct.currentSeat = 0;
  assert.ok(bid(direct, 0, 3).ok);
  assert.equal(direct.phase, 'playing');
  assert.equal(direct.landlordSeat, 0);
  assert.equal(direct.players[0].hand.length, 20);

  const allPass = startGame('test-game', () => 0.1);
  allPass.currentSeat = 0;
  assert.ok(bid(allPass, 0, 0).ok);
  assert.ok(bid(allPass, 1, 0).ok);
  assert.ok(bid(allPass, 2, 0).ok);
  assert.equal(allPass.landlordSeat, 0);
  assert.equal(allPass.players[0].hand.length, 20);
});

test('出牌必须压过上家，连续两家过牌后最后出牌者重新自由出牌', () => {
  const state = startGame('test-game', () => 0.1);
  state.phase = 'playing';
  state.landlordSeat = 0;
  state.currentSeat = 0;
  state.players[0].hand = cards(['3', '4', '5', '6', '7', '9']);
  state.players[1].hand = cards(['4', '5', '6', '7', '8']);
  state.players[2].hand = cards(['9', '9']);

  assert.ok(playCards(state, 0, ['3-spade', '4-spade', '5-spade', '6-spade', '7-spade']).ok);
  assert.equal(state.lastPlay.type, 'straight');
  assert.equal(state.currentSeat, 1);

  const rejected = playCards(state, 1, ['4-spade']);
  assert.equal(rejected.ok, false);
  assert.equal(rejected.code, 'NOT_GREATER');
  assert.equal(passTurn(state, 1).ok, true);
  assert.equal(passTurn(state, 2).ok, true);

  assert.equal(state.lastPlay, null);
  assert.equal(state.currentSeat, 0);
});

test('地主出完获胜、农民出完本机也记为胜利', () => {
  const landlordWin = startGame('test-game', () => 0.1);
  landlordWin.phase = 'playing';
  landlordWin.landlordSeat = 0;
  landlordWin.currentSeat = 0;
  landlordWin.players[0].hand = cards(['A']);
  assert.ok(playCards(landlordWin, 0, ['A-spade']).ok);
  assert.equal(toSnapshot(landlordWin).result, 'win');

  const farmerWin = startGame('test-game', () => 0.1);
  farmerWin.phase = 'playing';
  farmerWin.landlordSeat = 1;
  farmerWin.currentSeat = 2;
  farmerWin.players[2].hand = cards(['A']);
  assert.ok(playCards(farmerWin, 2, ['A-spade']).ok);
  assert.equal(farmerWin.winnerSeat, 2);
  assert.equal(toSnapshot(farmerWin).result, 'win');
});

test('对局结束后继续操作会被拒绝', () => {
  const state = startGame('test-game', () => 0.1);
  state.phase = 'finished';
  state.winnerSeat = 0;
  state.landlordSeat = 0;
  assert.equal(playCards(state, 0, ['A-spade']).code, 'FINISHED');
  assert.equal(passTurn(state, 0).code, 'FINISHED');
  assert.equal(bid(state, 0, 1).code, 'WRONG_PHASE');
});

test('电脑玩家会自动叫分并把回合推进到本机玩家', () => {
  const state = startGame('test-game', () => 0.9);
  state.currentSeat = 1;
  state.players[1].hand = cards([
    'A',
    'A',
    'A',
    '2',
    '2',
    'small-joker',
    'big-joker',
    '3',
    '4',
    '5',
    '6',
    '7',
    '8',
    '9',
    '10',
    'J',
    'Q',
  ]);

  runComputerTurns(state);
  assert.notEqual(state.landlordSeat, null);
  assert.ok(state.phase === 'playing' || state.phase === 'finished');
  if (state.phase === 'playing') assert.equal(state.currentSeat, 0);
});

test('候选枚举只返回能压过上家的牌型，自由出牌返回合法牌型', () => {
  const hand = cards(['5', '5', '6', '6', '7', '8', '9', '10', 'J']);
  const last = patternOf(['4', '4']);
  const plays = enumeratePlays(hand, last);
  assert.ok(plays.length > 0);
  for (const play of plays) assert.ok(comparePatterns(play, last) > 0);

  const lead = chooseLeadPattern(cards(['3', '3', '4', '5']));
  assert.ok(lead);
  assert.equal(lead.type, 'pair');
});
