import type { Card, CardRank } from '../contracts/card';
import { CARD_RANKS, CARD_SUITS } from '../contracts/card';

export type { Card, CardRank, CardSuit } from '../contracts/card';
export const SUITS = CARD_SUITS;
export const RANKS = CARD_RANKS;

/** 比较用的点数：A 为 14，人头牌为 11~13。21 点里有单独的取顶逻辑。 */
export function rankValue(rank: CardRank): number {
  if (rank === 'A') return 14;
  if (rank === 'K') return 13;
  if (rank === 'Q') return 12;
  if (rank === 'J') return 11;
  return Number(rank);
}

export function createDeck(): Card[] {
  return CARD_SUITS.flatMap((suit) =>
    CARD_RANKS.map((rank) => ({ id: `${rank}-${suit}`, rank, suit })),
  );
}

export function shuffle<T>(source: readonly T[], random: () => number = Math.random): T[] {
  const result = [...source];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    // noUncheckedIndexedAccess 下下标访问为 T | undefined，越界时跳过这次交换
    const current = result[i];
    const target = result[j];
    if (current === undefined || target === undefined) continue;
    result[i] = target;
    result[j] = current;
  }
  return result;
}
