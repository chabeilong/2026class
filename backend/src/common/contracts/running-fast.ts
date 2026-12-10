import type { Card } from './card';

export const PATTERN_TYPES = [
  'single',
  'pair',
  'triple',
  'triple-single',
  'straight',
  'double-straight',
  'bomb',
] as const;
export type PatternType = (typeof PATTERN_TYPES)[number];

export interface CardPattern {
  type: PatternType;
  mainRank: number;
  length: number;
  cards: Card[];
}

export type RunningFastPhase = 'playing' | 'finished';

export interface RunningFastPlayerSnapshot {
  seat: number;
  cardCount: number;
  hand: Card[] | null;
}

export interface RunningFastSnapshot {
  id: string;
  phase: RunningFastPhase;
  currentSeat: number;
  players: RunningFastPlayerSnapshot[];
  lastPlay: CardPattern | null;
  winnerSeat: number | null;
  result: 'win' | 'lose' | null;
  startedAt: string;
  finishedAt: string | null;
}
