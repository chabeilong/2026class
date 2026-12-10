export const GAME_RESULTS = ['win', 'lose', 'draw', 'aborted'] as const;
export type GameResult = (typeof GAME_RESULTS)[number];

export interface GameRecordSummary {
  id: string;
  gameId: string;
  result: GameResult;
  playedAt: string;
}

export interface GameRecordListPayload {
  items: GameRecordSummary[];
  total: number;
  persisted: boolean;
}

export interface GameStatsPayload {
  gameId: string;
  wins: number;
  losses: number;
  draws: number;
  total: number;
  persisted: boolean;
}

export interface RecordGameResultInput {
  gameId: string;
  result: GameResult;
  detail: Record<string, unknown> | null;
  durationMs: number | null;
}
