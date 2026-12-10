import { request } from './http';
import type { Card, GameOutcome } from './types';

export type BlackjackPhase = 'playing' | 'finished';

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
  outcome: GameOutcome | null;
  remainingCards: number;
  startedAt: string;
  finishedAt: string | null;
}

export const startBlackjack = (): Promise<BlackjackSnapshot> =>
  request<BlackjackSnapshot>('/blackjack/games', { method: 'POST' });

export const getBlackjack = (id: string): Promise<BlackjackSnapshot> =>
  request<BlackjackSnapshot>(`/blackjack/games/${encodeURIComponent(id)}`);

export const bonusDrawBlackjack = (id: string): Promise<BlackjackSnapshot> =>
  request<BlackjackSnapshot>(`/blackjack/games/${encodeURIComponent(id)}/bonus-draw`, {
    method: 'POST',
  });

export const drawBlackjack = (id: string): Promise<BlackjackSnapshot> =>
  request<BlackjackSnapshot>(`/blackjack/games/${encodeURIComponent(id)}/draw`, { method: 'POST' });

export const redrawBlackjack = (id: string): Promise<BlackjackSnapshot> =>
  request<BlackjackSnapshot>(`/blackjack/games/${encodeURIComponent(id)}/redraw`, {
    method: 'POST',
  });
