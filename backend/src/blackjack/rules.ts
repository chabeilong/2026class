import { rankValue } from '../common/cards/deck';
import type { BlackjackOutcome } from '../common/contracts/blackjack';
import type { Card } from '../common/contracts/card';

export type { BlackjackOutcome } from '../common/contracts/blackjack';

export interface HandValue {
  total: number;
  soft: boolean;
}

export function handValue(cards: readonly Card[]): HandValue {
  let total = 0;
  let acesAsEleven = 0;

  for (const card of cards) {
    if (card.rank === 'A') {
      total += 11;
      acesAsEleven += 1;
    } else {
      total += Math.min(rankValue(card.rank), 10);
    }
  }

  while (total > 21 && acesAsEleven > 0) {
    total -= 10;
    acesAsEleven -= 1;
  }

  return { total, soft: acesAsEleven > 0 };
}

export function compareHands(player: readonly Card[], dealer: readonly Card[]): BlackjackOutcome {
  const playerTotal = handValue(player).total;
  const dealerTotal = handValue(dealer).total;

  // 多回合规则下双方可能同时爆牌，此时按平局处理。
  if (playerTotal > 21 && dealerTotal > 21) return 'draw';
  if (playerTotal > 21) return 'lose';
  if (dealerTotal > 21) return 'win';
  if (playerTotal > dealerTotal) return 'win';
  if (playerTotal < dealerTotal) return 'lose';
  return 'draw';
}
