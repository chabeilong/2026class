import type { Card } from './card';

export type BlackjackPhase = 'playing' | 'finished';

export type BlackjackOutcome = 'win' | 'lose' | 'draw';

export interface BlackjackSnapshot {
  id: string;
  phase: BlackjackPhase;
  round: number;
  playerCards: Card[];
  dealerCards: Card[];
  dealerHiddenCount: number;
  playerTotal: number;
  dealerTotal: number;
  canBonusDraw: boolean;
  canRedraw: boolean;
  outcome: BlackjackOutcome | null;
  remainingCards: number;
  startedAt: string;
  finishedAt: string | null;
}
