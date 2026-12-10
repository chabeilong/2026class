const test = require('node:test');
const assert = require('node:assert/strict');

const {
  identifyPattern,
  comparePatterns,
  enumeratePlays,
} = require('../dist/running-fast/patterns.js');
const {
  startGame,
  playCards,
  passTurn,
  runComputerTurns,
  toSnapshot,
} = require('../dist/running-fast/engine.js');

const c = (rank, suit = 'spade') => ({ id: `${rank}-${suit}`, rank, suit });
const patternOf = (ranks) => identifyPattern(ranks.map((rank) => c(rank)));

test('识别基础牌型与 A2345 顺子', () => {
  assert.equal(patternOf(['9']).type, 'single');
  assert.equal(patternOf(['9', '9']).type, 'pair');
  assert.equal(patternOf(['9', '9', '9']).type, 'triple');
  assert.equal(patternOf(['9', '9', '9', '3']).type, 'triple-single');
  assert.equal(patternOf(['9', '9', '9', '9']).type, 'bomb');
  assert.equal(patternOf(['A', '2', '3', '4', '5']).type, 'straight');
  assert.equal(patternOf(['A', '2', '3', '4', '5']).mainRank, 5);
  assert.equal(patternOf(['10', 'J', 'Q', 'K', 'A']).mainRank, 14);
  assert.equal(patternOf(['5', '5', '6', '6', '7', '7']).type, 'double-straight');
  assert.equal(identifyPattern([c('2'), c('3'), c('9')]), null);
});

test('炸弹压普通牌型，顺子需同长度同类型', () => {
  const bomb = patternOf(['8', '8', '8', '8']);
  const straight = patternOf(['3', '4', '5', '6', '7']);
  assert.ok(comparePatterns(bomb, straight) > 0);
  assert.ok(comparePatterns(straight, bomb) < 0);

  const biggerStraight = patternOf(['4', '5', '6', '7', '8']);
  assert.ok(comparePatterns(biggerStraight, straight) > 0);
  assert.ok(comparePatterns(patternOf(['4', '5', '6', '7', '8', '9']), straight) < 0);
  assert.ok(comparePatterns(patternOf(['9', '9']), straight) < 0);
});

test('电脑玩家枚举出的候选牌型均能压过上家且按弱到强排序', () => {
  const hand = [c('5'), c('5'), c('6'), c('6'), c('7')];
  const last = patternOf(['4', '4']);
  const plays = enumeratePlays(hand, last);
  assert.ok(plays.length > 0);
  assert.equal(plays[0].type, 'pair');
  assert.equal(plays[0].mainRank, 5);
  for (const play of plays) {
    assert.ok(comparePatterns(play, last) > 0);
  }

  const lowAceStraight = enumeratePlays([c('A'), c('2'), c('3'), c('4'), c('5')], null);
  assert.ok(lowAceStraight.some((play) => play.type === 'straight' && play.mainRank === 5));
});

test('开局每人 16 张，方块 3 持有者先出且本机玩家手牌可见', () => {
  const state = startGame('test-game', () => 0.31);
  assert.equal(state.players.length, 3);
  for (const player of state.players) assert.equal(player.hand.length, 16);
  const leader = state.players.find((player) =>
    player.hand.some((card) => card.rank === '3' && card.suit === 'diamond'),
  );
  assert.equal(state.currentSeat, leader.seat);

  const snapshot = toSnapshot(state);
  assert.equal(snapshot.players[0].hand.length, 16);
  assert.equal(snapshot.players[1].hand, null);
});

test('非当前回合、重复卡牌与首出过牌会被拒绝', () => {
  const state = startGame('test-game', () => 0.72);
  const otherSeat = (state.currentSeat + 1) % 3;
  assert.equal(playCards(state, otherSeat, ['A-spade']).code, 'NOT_YOUR_TURN');
  assert.equal(passTurn(state, state.currentSeat).code, 'MUST_LEAD');

  const seat = state.currentSeat;
  const firstCard = state.players[seat].hand[0];
  assert.equal(playCards(state, seat, [firstCard.id, firstCard.id]).code, 'INVALID_CARDS');
});

test('连续两家过牌后由最后出牌者重新自由出牌', () => {
  const state = startGame('test-game', () => 0.11);
  state.leaderSeat = 1;
  state.lastPlay = patternOf(['7']);
  state.currentSeat = 2;

  assert.equal(passTurn(state, 2).ok, true);
  assert.equal(state.currentSeat, 0);
  assert.equal(passTurn(state, 0).ok, true);
  assert.equal(state.currentSeat, 1);
  assert.equal(state.lastPlay, null);
  assert.equal(state.leaderSeat, null);
});

test('出完手牌立即判定本机玩家胜利', () => {
  const state = startGame('test-game', () => 0.5);
  state.currentSeat = 0;
  state.lastPlay = null;
  state.leaderSeat = null;
  state.players[0].hand = [c('A', 'heart')];

  const result = playCards(state, 0, ['A-heart']);
  assert.equal(result.ok, true);
  assert.equal(state.phase, 'finished');
  assert.equal(state.winnerSeat, 0);
  assert.equal(toSnapshot(state).result, 'win');
});

test('电脑玩家会自动出牌推进回合', () => {
  const state = startGame('test-game', () => 0.9);
  state.currentSeat = 1;
  state.lastPlay = null;
  state.players[1].hand = [c('3', 'heart')];

  runComputerTurns(state);
  assert.equal(state.phase, 'finished');
  assert.equal(state.winnerSeat, 1);
  assert.equal(toSnapshot(state).result, 'lose');
});
