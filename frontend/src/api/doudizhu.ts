import { request } from './http';
import type { CardRank, CardSuit, JokerRank } from './types';

export type DoudizhuCardRank = CardRank | JokerRank;
export type DoudizhuCardSuit = CardSuit | 'joker';

export interface DoudizhuCard {
  id: string;
  rank: DoudizhuCardRank;
  suit: DoudizhuCardSuit;
}

export type DoudizhuPatternType =
  | 'single'
  | 'pair'
  | 'triple'
  | 'triple-single'
  | 'triple-pair'
  | 'straight'
  | 'double-straight'
  | 'plane'
  | 'plane-single'
  | 'plane-pair'
  | 'bomb'
  | 'rocket';

export interface DoudizhuPattern {
  type: DoudizhuPatternType;
  mainRank: number;
  length: number;
  cards: DoudizhuCard[];
}

export type DoudizhuPhase = 'bidding' | 'playing' | 'finished';

export interface DoudizhuPlayerSnapshot {
  seat: number;
  cardCount: number;
  hand: DoudizhuCard[] | null;
  bid: number | null;
  isLandlord: boolean;
}

export interface DoudizhuSnapshot {
  id: string;
  phase: DoudizhuPhase;
  currentSeat: number;
  landlordSeat: number | null;
  bottomCards: DoudizhuCard[] | null;
  players: DoudizhuPlayerSnapshot[];
  lastPlay: DoudizhuPattern | null;
  lastPlaySeat: number | null;
  winnerSeat: number | null;
  result: 'win' | 'lose' | null;
  startedAt: string;
  finishedAt: string | null;
}

export const startDoudizhu = (): Promise<DoudizhuSnapshot> =>
  request<DoudizhuSnapshot>('/doudizhu/games', { method: 'POST' });

export const getDoudizhu = (id: string): Promise<DoudizhuSnapshot> =>
  request<DoudizhuSnapshot>(`/doudizhu/games/${encodeURIComponent(id)}`);

export const bidDoudizhu = (id: string, score: number): Promise<DoudizhuSnapshot> =>
  request<DoudizhuSnapshot>(`/doudizhu/games/${encodeURIComponent(id)}/bid`, {
    method: 'POST',
    body: { score },
  });

export const playDoudizhu = (id: string, cardIds: readonly string[]): Promise<DoudizhuSnapshot> =>
  request<DoudizhuSnapshot>(`/doudizhu/games/${encodeURIComponent(id)}/play`, {
    method: 'POST',
    body: { cardIds },
  });

export const passDoudizhu = (id: string): Promise<DoudizhuSnapshot> =>
  request<DoudizhuSnapshot>(`/doudizhu/games/${encodeURIComponent(id)}/pass`, { method: 'POST' });
