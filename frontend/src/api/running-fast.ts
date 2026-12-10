import { request } from './http';
import type { Card } from './types';

export type PatternType =
  'single' | 'pair' | 'triple' | 'triple-single' | 'straight' | 'double-straight' | 'bomb';

export interface CardPattern {
  type: PatternType;
  mainRank: number;
  length: number;
  cards: Card[];
}

export interface RunningFastPlayerSnapshot {
  seat: number;
  cardCount: number;
  hand: Card[] | null;
}

export interface RunningFastSnapshot {
  id: string;
  phase: 'playing' | 'finished';
  currentSeat: number;
  players: RunningFastPlayerSnapshot[];
  lastPlay: CardPattern | null;
  winnerSeat: number | null;
  result: 'win' | 'lose' | null;
  startedAt: string;
  finishedAt: string | null;
}

export const startRunningFast = (): Promise<RunningFastSnapshot> =>
  request<RunningFastSnapshot>('/running-fast/games', { method: 'POST' });

export const getRunningFast = (id: string): Promise<RunningFastSnapshot> =>
  request<RunningFastSnapshot>(`/running-fast/games/${encodeURIComponent(id)}`);

export const playRunningFast = (
  id: string,
  cardIds: readonly string[],
): Promise<RunningFastSnapshot> =>
  request<RunningFastSnapshot>(`/running-fast/games/${encodeURIComponent(id)}/play`, {
    method: 'POST',
    body: { cardIds },
  });

export const passRunningFast = (id: string): Promise<RunningFastSnapshot> =>
  request<RunningFastSnapshot>(`/running-fast/games/${encodeURIComponent(id)}/pass`, {
    method: 'POST',
  });
