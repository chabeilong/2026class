import type { CardRank, CardSuit } from './card';

export const JOKER_RANKS = ['small-joker', 'big-joker'] as const;
export type JokerRank = (typeof JOKER_RANKS)[number];

export type DoudizhuCardRank = CardRank | JokerRank;
export type DoudizhuCardSuit = CardSuit | 'joker';

export interface DoudizhuCard {
  readonly id: string;
  readonly rank: DoudizhuCardRank;
  readonly suit: DoudizhuCardSuit;
}

export const DOUDIZHU_PATTERN_TYPES = [
  'single',
  'pair',
  'triple',
  'triple-single',
  'triple-pair',
  'straight',
  'double-straight',
  'plane',
  'plane-single',
  'plane-pair',
  'bomb',
  'rocket',
] as const;
export type DoudizhuPatternType = (typeof DOUDIZHU_PATTERN_TYPES)[number];

export interface DoudizhuPattern {
  type: DoudizhuPatternType;
  /** 主体牌型的比较点数：单/对/三按牌点，顺子/连对/飞机按最大值 */
  mainRank: number;
  length: number;
  cards: DoudizhuCard[];
}

export type DoudizhuPhase = 'bidding' | 'playing' | 'finished';

export interface DoudizhuPlayerSnapshot {
  seat: number;
  cardCount: number;
  /** 仅本机玩家返回手牌，电脑玩家恒为 null */
  hand: DoudizhuCard[] | null;
  /** 叫分阶段该玩家叫的分数，0 表示不叫，未叫到为 null */
  bid: number | null;
  isLandlord: boolean;
}

export interface DoudizhuSnapshot {
  id: string;
  phase: DoudizhuPhase;
  currentSeat: number;
  landlordSeat: number | null;
  /** 叫分阶段底牌不可见，地主确定后展示具体牌面 */
  bottomCards: DoudizhuCard[] | null;
  players: DoudizhuPlayerSnapshot[];
  lastPlay: DoudizhuPattern | null;
  lastPlaySeat: number | null;
  winnerSeat: number | null;
  result: 'win' | 'lose' | null;
  startedAt: string;
  finishedAt: string | null;
}
