import { createDeck, shuffle } from '../common/cards/deck';
import type { Card } from '../common/contracts/card';
import type {
  CardPattern,
  RunningFastPhase,
  RunningFastSnapshot,
} from '../common/contracts/running-fast';
import { comparePatterns, enumeratePlays, identifyPattern } from './patterns';

export const HAND_SIZE = 16;
const PLAYER_COUNT = 3;

export type ActionFailureCode =
  'FINISHED' | 'NOT_YOUR_TURN' | 'MUST_LEAD' | 'INVALID_CARDS' | 'INVALID_PATTERN' | 'NOT_GREATER';

export type ActionResult = { ok: true } | { ok: false; code: ActionFailureCode; reason: string };

export interface RunningFastPlayer {
  seat: number;
  hand: Card[];
  isHuman: boolean;
}

export interface RunningFastState {
  id: string;
  players: RunningFastPlayer[];
  currentSeat: number;
  lastPlay: CardPattern | null;
  leaderSeat: number | null;
  passCount: number;
  phase: RunningFastPhase;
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

/**
 * 规则要求「持方块 3 者先出」，但 52 张牌只发 48 张。
 * 若方块 3 恰好落在被移出的 4 张里，就与一张手牌互换，
 * 保证规则承诺永远成立——而不是静默退化成座位 0 先出。
 */
function ensureDiamondThreeIsDealt(deck: Card[], dealtCount: number, random: () => number): void {
  const index = deck.findIndex((card) => card.rank === '3' && card.suit === 'diamond');
  if (index === -1 || index < dealtCount) return;

  const swapIndex = Math.floor(random() * dealtCount);
  const diamondThree = deck[index];
  const target = deck[swapIndex];
  if (diamondThree === undefined || target === undefined) return;

  deck[swapIndex] = diamondThree;
  deck[index] = target;
}

export function startGame(id: string, random: () => number = Math.random): RunningFastState {
  const deck = shuffle(createDeck(), random);
  ensureDiamondThreeIsDealt(deck, PLAYER_COUNT * HAND_SIZE, random);

  const players: RunningFastPlayer[] = Array.from({ length: PLAYER_COUNT }, (_, seat) => ({
    seat,
    hand: deck.splice(0, HAND_SIZE),
    isHuman: seat === 0,
  }));

  const leader = players.find((player) =>
    player.hand.some((card) => card.rank === '3' && card.suit === 'diamond'),
  );
  if (leader === undefined) {
    // 发牌阶段已保证方块 3 在手，这里失败说明上游被改动，应当直接暴露而不是兜底
    throw new Error('发牌异常：方块 3 未进入任何玩家手牌');
  }

  return {
    id,
    players,
    currentSeat: leader.seat,
    lastPlay: null,
    leaderSeat: null,
    passCount: 0,
    phase: 'playing',
    winnerSeat: null,
    createdAt: Date.now(),
    finishedAt: null,
    recorded: false,
  };
}

function validateTurn(state: RunningFastState, seat: number): ActionResult | null {
  if (state.phase !== 'playing') return fail('FINISHED', '对局已结束');
  if (seat !== state.currentSeat) return fail('NOT_YOUR_TURN', '当前不是该玩家的回合');
  return null;
}

export function playCards(
  state: RunningFastState,
  seat: number,
  cardIds: readonly string[],
): ActionResult {
  const turnError = validateTurn(state, seat);
  if (turnError) return turnError;

  const player = state.players[seat];
  if (!player || cardIds.length === 0) return fail('INVALID_CARDS', '请至少选择一张牌');

  const selected: Card[] = [];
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
    return fail('NOT_GREATER', '出牌必须大于上家');
  }

  player.hand = player.hand.filter((card) => !usedIds.has(card.id));
  state.lastPlay = pattern;
  state.leaderSeat = seat;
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

export function passTurn(state: RunningFastState, seat: number): ActionResult {
  const turnError = validateTurn(state, seat);
  if (turnError) return turnError;
  if (state.lastPlay === null) return fail('MUST_LEAD', '你是首出玩家，不能过牌');

  const leader = state.leaderSeat;
  state.passCount += 1;
  state.currentSeat = (seat + 1) % PLAYER_COUNT;

  if (state.passCount >= 2) {
    state.lastPlay = null;
    state.leaderSeat = null;
    state.passCount = 0;
    state.currentSeat = leader ?? state.currentSeat;
  }

  return { ok: true };
}

/** 由服务端连续驱动电脑玩家，直到轮到本机玩家或对局结束。 */
export function runComputerTurns(state: RunningFastState): void {
  let guard = 0;
  while (
    state.phase === 'playing' &&
    state.players[state.currentSeat]?.isHuman === false &&
    guard < 200
  ) {
    guard += 1;
    const seat = state.currentSeat;
    const player = state.players[seat];
    if (!player) break;

    const candidates = enumeratePlays(player.hand, state.lastPlay);
    const chosen = candidates[0];
    const result = chosen
      ? playCards(
          state,
          seat,
          chosen.cards.map((card) => card.id),
        )
      : passTurn(state, seat);

    if (!result.ok) break;
  }
}

export function toSnapshot(state: RunningFastState): RunningFastSnapshot {
  return {
    id: state.id,
    phase: state.phase,
    currentSeat: state.currentSeat,
    players: state.players.map((player) => ({
      seat: player.seat,
      cardCount: player.hand.length,
      hand: player.isHuman ? [...player.hand] : null,
    })),
    lastPlay: state.lastPlay,
    winnerSeat: state.winnerSeat,
    result: state.winnerSeat === null ? null : state.winnerSeat === 0 ? 'win' : 'lose',
    startedAt: new Date(state.createdAt).toISOString(),
    finishedAt: state.finishedAt === null ? null : new Date(state.finishedAt).toISOString(),
  };
}
