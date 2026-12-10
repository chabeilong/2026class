import { rankValue, shuffle } from '../common/cards/deck';
import { CARD_RANKS, CARD_SUITS } from '../common/contracts/card';
import type { DoudizhuCard, DoudizhuCardRank } from '../common/contracts/doudizhu';

/**
 * 斗地主点数：3 最小，2 大于 A，小王、大王依次最大。
 * 与 21 点/跑得快不同，所以不能直接复用 rankValue 的 2 点映射。
 */
export function doudizhuRankValue(rank: DoudizhuCardRank): number {
  if (rank === 'small-joker') return 16;
  if (rank === 'big-joker') return 17;
  if (rank === '2') return 15;
  return rankValue(rank);
}

export function createDoudizhuDeck(): DoudizhuCard[] {
  const standard: DoudizhuCard[] = CARD_SUITS.flatMap((suit) =>
    CARD_RANKS.map((rank) => ({ id: `${rank}-${suit}`, rank, suit })),
  );

  return [
    ...standard,
    { id: 'small-joker', rank: 'small-joker', suit: 'joker' },
    { id: 'big-joker', rank: 'big-joker', suit: 'joker' },
  ];
}

export function shuffleDoudizhuDeck(random: () => number = Math.random): DoudizhuCard[] {
  return shuffle(createDoudizhuDeck(), random);
}
