import { createDeck, shuffle } from '../common/cards/deck';
import type {
  BlackjackOutcome,
  BlackjackPhase,
  BlackjackSnapshot,
} from '../common/contracts/blackjack';
import type { Card } from '../common/contracts/card';
import { compareHands, handValue } from './rules';

export interface BlackjackGameState {
  id: string;
  deck: Card[];
  playerCards: Card[];
  dealerCards: Card[];
  phase: BlackjackPhase;
  round: number;
  canBonusDraw: boolean;
  canRedraw: boolean;
  outcome: BlackjackOutcome | null;
  createdAt: number;
  finishedAt: number | null;
  recorded: boolean;
}

/**
 * 规则违例：客户端可以触发的非法操作。
 * 服务层据此翻译成 4xx，避免「重复加抽」这类客户端错误被 Nest 当成 500。
 */
export class BlackjackRuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BlackjackRuleError';
  }
}

function draw(state: BlackjackGameState): Card {
  const card = state.deck.pop();
  if (!card) throw new Error('牌堆已空，无法继续发牌');
  return card;
}

function finish(state: BlackjackGameState): void {
  state.phase = 'finished';
  state.finishedAt = Date.now();
  state.outcome = compareHands(state.playerCards, state.dealerCards);
  state.canBonusDraw = false;
  state.canRedraw = false;
}

function settleIfRoundOver(state: BlackjackGameState): void {
  const playerTotal = handValue(state.playerCards).total;
  const dealerTotal = handValue(state.dealerCards).total;

  if (playerTotal > 21 || dealerTotal > 21 || state.deck.length < 2) {
    finish(state);
  }
}

function assertPlaying(state: BlackjackGameState): void {
  if (state.phase !== 'playing') throw new Error('对局已结束，不能继续操作');
}

export function createGame(id: string, random: () => number = Math.random): BlackjackGameState {
  const state: BlackjackGameState = {
    id,
    deck: shuffle(createDeck(), random),
    playerCards: [],
    dealerCards: [],
    phase: 'playing',
    round: 1,
    canBonusDraw: true,
    canRedraw: true,
    outcome: null,
    createdAt: Date.now(),
    finishedAt: null,
    recorded: false,
  };

  state.playerCards.push(draw(state));
  state.dealerCards.push(draw(state));

  return state;
}

/** 第一回合可选加抽一张，整局仅一次。 */
export function bonusDraw(state: BlackjackGameState): void {
  assertPlaying(state);
  if (state.round !== 1 || !state.canBonusDraw) {
    throw new BlackjackRuleError('第一回合的加抽机会已用完');
  }

  state.canBonusDraw = false;
  if (state.deck.length === 0) {
    finish(state);
    return;
  }

  state.playerCards.push(draw(state));
  settleIfRoundOver(state);
}

/** 进入下一回合，双方各抽一张；没有停牌操作。 */
export function nextRound(state: BlackjackGameState): void {
  assertPlaying(state);
  if (state.deck.length < 2) {
    finish(state);
    return;
  }

  state.round += 1;
  state.canBonusDraw = false;
  state.playerCards.push(draw(state));
  state.dealerCards.push(draw(state));

  settleIfRoundOver(state);
}

/** 弃牌重抽：弃掉当前手牌，重新抽一张，整局仅一次。 */
export function redraw(state: BlackjackGameState): void {
  assertPlaying(state);
  if (!state.canRedraw) throw new BlackjackRuleError('本局已经使用过弃牌重抽');

  state.canRedraw = false;
  if (state.deck.length === 0) {
    finish(state);
    return;
  }

  state.playerCards = [draw(state)];
  settleIfRoundOver(state);
}

export function toSnapshot(state: BlackjackGameState): BlackjackSnapshot {
  return {
    id: state.id,
    phase: state.phase,
    round: state.round,
    playerCards: [...state.playerCards],
    dealerCards: [...state.dealerCards],
    dealerHiddenCount: 0,
    playerTotal: handValue(state.playerCards).total,
    dealerTotal: handValue(state.dealerCards).total,
    canBonusDraw: state.phase === 'playing' && state.round === 1 && state.canBonusDraw,
    canRedraw: state.phase === 'playing' && state.canRedraw,
    outcome: state.outcome,
    remainingCards: state.deck.length,
    startedAt: new Date(state.createdAt).toISOString(),
    finishedAt: state.finishedAt === null ? null : new Date(state.finishedAt).toISOString(),
  };
}
