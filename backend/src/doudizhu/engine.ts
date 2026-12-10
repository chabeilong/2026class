import type {
  DoudizhuCard,
  DoudizhuPattern,
  DoudizhuPhase,
  DoudizhuSnapshot,
} from '../common/contracts/doudizhu';
import { doudizhuRankValue, shuffleDoudizhuDeck } from './deck';
import { chooseLeadPattern, comparePatterns, enumeratePlays, identifyPattern } from './patterns';

export const PLAYER_COUNT = 3;
export const HAND_SIZE = 17;
export const BOTTOM_CARD_COUNT = 3;
export const MAX_BID = 3;

export type ActionFailureCode =
  | 'FINISHED'
  | 'WRONG_PHASE'
  | 'NOT_YOUR_TURN'
  | 'INVALID_BID'
  | 'INVALID_CARDS'
  | 'INVALID_PATTERN'
  | 'NOT_GREATER'
  | 'MUST_LEAD';

export type ActionResult = { ok: true } | { ok: false; code: ActionFailureCode; reason: string };

export interface DoudizhuPlayer {
  seat: number;
  hand: DoudizhuCard[];
  isHuman: boolean;
  bid: number | null;
}

export interface DoudizhuState {
  id: string;
  players: DoudizhuPlayer[];
  bottomCards: DoudizhuCard[];
  phase: DoudizhuPhase;
  currentSeat: number;
  landlordSeat: number | null;
  highestBid: number;
  highestBidder: number | null;
  lastPlay: DoudizhuPattern | null;
  lastPlaySeat: number | null;
  passCount: number;
  winnerSeat: number | null;
  createdAt: number;
  finishedAt: number | null;
  recorded: boolean;
}

const fail = (code: ActionFailureCode, reason: string): ActionResult => ({
  ok: false,
  code,
  reason,
});

export function startGame(id: string, random: () => number = Math.random): DoudizhuState {
  const deck = shuffleDoudizhuDeck(random);
  const players: DoudizhuPlayer[] = Array.from({ length: PLAYER_COUNT }, (_, seat) => ({
    seat,
    hand: deck.splice(0, HAND_SIZE),
    isHuman: seat === 0,
    bid: null,
  }));
  const bottomCards = deck.splice(0, BOTTOM_CARD_COUNT);
  const startSeat = Math.floor(random() * PLAYER_COUNT) % PLAYER_COUNT;

  return {
    id,
    players,
    bottomCards,
    phase: 'bidding',
    currentSeat: startSeat,
    landlordSeat: null,
    highestBid: 0,
    highestBidder: null,
    lastPlay: null,
    lastPlaySeat: null,
    passCount: 0,
    winnerSeat: null,
    createdAt: Date.now(),
    finishedAt: null,
    recorded: false,
  };
}

function validateTurn(state: DoudizhuState, seat: number): ActionResult | null {
  if (state.phase === 'finished') return fail('FINISHED', '对局已结束');
  if (seat !== state.currentSeat) return fail('NOT_YOUR_TURN', '当前不是该玩家的回合');
  return null;
}

function finalizeBidding(state: DoudizhuState): void {
  const landlordSeat = state.highestBidder ?? 0;
  state.landlordSeat = landlordSeat;
  state.phase = 'playing';
  state.currentSeat = landlordSeat;
  state.lastPlay = null;
  state.lastPlaySeat = null;
  state.passCount = 0;

  const landlord = state.players[landlordSeat];
  if (!landlord) return;
  landlord.hand = [...landlord.hand, ...state.bottomCards];

  // 三家都不叫时按本机以 1 分成为地主处理，避免无限流局。
  if (state.highestBidder === null) {
    state.highestBid = 1;
    state.highestBidder = landlordSeat;
    landlord.bid = 1;
  }
}

export function bid(state: DoudizhuState, seat: number, score: number): ActionResult {
  if (state.phase !== 'bidding') return fail('WRONG_PHASE', '当前不在叫分阶段');
  const turnError = validateTurn(state, seat);
  if (turnError) return turnError;
  if (!Number.isInteger(score) || score < 0 || score > MAX_BID) {
    return fail('INVALID_BID', '叫分只能是 0 到 3 的整数');
  }
  if (score > 0 && score <= state.highestBid) {
    return fail('INVALID_BID', '叫分必须高于当前最高分');
  }

  const player = state.players[seat];
  if (!player) return fail('INVALID_BID', '玩家不存在');
  player.bid = score;

  if (score > 0) {
    state.highestBid = score;
    state.highestBidder = seat;
  }

  const everyoneCalled = state.players.every((item) => item.bid !== null);
  if (score === MAX_BID || everyoneCalled) {
    finalizeBidding(state);
    return { ok: true };
  }

  state.currentSeat = (seat + 1) % PLAYER_COUNT;
  return { ok: true };
}

export function playCards(
  state: DoudizhuState,
  seat: number,
  cardIds: readonly string[],
): ActionResult {
  const turnError = validateTurn(state, seat);
  if (turnError) return turnError;
  if (state.phase !== 'playing') return fail('WRONG_PHASE', '当前不在出牌阶段');

  const player = state.players[seat];
  if (!player || cardIds.length === 0) return fail('INVALID_CARDS', '请至少选择一张牌');

  const selected: DoudizhuCard[] = [];
  const usedIds = new Set<string>();
  for (const id of cardIds) {
    const card = player.hand.find((item) => item.id === id);
    if (!card || usedIds.has(id)) return fail('INVALID_CARDS', '选择的牌不在手牌中或重复选择');
    usedIds.add(id);
    selected.push(card);
  }

  const pattern = identifyPattern(selected);
  if (!pattern) return fail('INVALID_PATTERN', '这组牌不构成合法牌型');
  if (state.lastPlay && comparePatterns(pattern, state.lastPlay) <= 0) {
    return fail('NOT_GREATER', '出牌必须压过上家');
  }

  player.hand = player.hand.filter((card) => !usedIds.has(card.id));
  state.lastPlay = pattern;
  state.lastPlaySeat = seat;
  state.passCount = 0;

  if (player.hand.length === 0) {
    state.phase = 'finished';
    state.winnerSeat = seat;
    state.finishedAt = Date.now();
  } else {
    state.currentSeat = (seat + 1) % PLAYER_COUNT;
  }

  return { ok: true };
}

export function passTurn(state: DoudizhuState, seat: number): ActionResult {
  const turnError = validateTurn(state, seat);
  if (turnError) return turnError;
  if (state.phase !== 'playing') return fail('WRONG_PHASE', '当前不在出牌阶段');
  if (state.lastPlay === null) return fail('MUST_LEAD', '你是首出玩家，不能过牌');

  const leader = state.lastPlaySeat;
  state.passCount += 1;
  state.currentSeat = (seat + 1) % PLAYER_COUNT;

  if (state.passCount >= 2) {
    state.lastPlay = null;
    state.lastPlaySeat = null;
    state.passCount = 0;
    state.currentSeat = leader ?? state.currentSeat;
  }

  return { ok: true };
}

/** 手牌强度启发式：王、2、A 与炸弹越多，叫分越高。 */
function evaluateHand(hand: readonly DoudizhuCard[]): number {
  let score = 0;
  const counts = new Map<number, number>();

  for (const card of hand) {
    const value = doudizhuRankValue(card.rank);
    if (value === 17) score += 4;
    else if (value === 16) score += 3;
    else if (value === 15) score += 2;
    else if (value === 14) score += 1;
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  for (const count of counts.values()) {
    if (count === 4) score += 4;
  }

  return score;
}

function chooseComputerBid(hand: readonly DoudizhuCard[], highestBid: number): number {
  const strength = evaluateHand(hand);
  let desired = 0;
  if (strength >= 10) desired = 3;
  else if (strength >= 7) desired = 2;
  else if (strength >= 4) desired = 1;

  return desired > highestBid ? desired : 0;
}

function chooseComputerPlay(
  player: DoudizhuPlayer,
  lastPlay: DoudizhuPattern | null,
): DoudizhuPattern | null {
  if (lastPlay === null) return chooseLeadPattern(player.hand);
  return enumeratePlays(player.hand, lastPlay)[0] ?? null;
}

/** 由服务端连续驱动电脑玩家，直到轮到本机玩家或对局结束。 */
export function runComputerTurns(state: DoudizhuState): void {
  let guard = 0;
  while (guard < 300) {
    guard += 1;
    if (state.phase === 'finished') return;

    const player = state.players[state.currentSeat];
    if (!player || player.isHuman) return;

    if (state.phase === 'bidding') {
      const score = chooseComputerBid(player.hand, state.highestBid);
      if (!bid(state, player.seat, score).ok) return;
      continue;
    }

    const chosen = chooseComputerPlay(player, state.lastPlay);
    const result = chosen
      ? playCards(
          state,
          player.seat,
          chosen.cards.map((card) => card.id),
        )
      : passTurn(state, player.seat);

    if (!result.ok) return;
  }
}

function resolveResult(state: DoudizhuState): 'win' | 'lose' | null {
  if (state.winnerSeat === null || state.landlordSeat === null) return null;
  const humanIsLandlord = state.landlordSeat === 0;
  const landlordWon = state.winnerSeat === state.landlordSeat;
  return humanIsLandlord === landlordWon ? 'win' : 'lose';
}

export function toSnapshot(state: DoudizhuState): DoudizhuSnapshot {
  return {
    id: state.id,
    phase: state.phase,
    currentSeat: state.currentSeat,
    landlordSeat: state.landlordSeat,
    bottomCards: state.phase === 'bidding' ? null : [...state.bottomCards],
    players: state.players.map((player) => ({
      seat: player.seat,
      cardCount: player.hand.length,
      hand: player.isHuman ? [...player.hand] : null,
      bid: player.bid,
      isLandlord: state.landlordSeat === player.seat,
    })),
    lastPlay: state.lastPlay,
    lastPlaySeat: state.lastPlaySeat,
    winnerSeat: state.winnerSeat,
    result: resolveResult(state),
    startedAt: new Date(state.createdAt).toISOString(),
    finishedAt: state.finishedAt === null ? null : new Date(state.finishedAt).toISOString(),
  };
}
