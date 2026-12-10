// 与后端 common/contracts 对齐的共享类型。前端不得 import 后端实现，
// 因此这里是与后端契约对应的一份声明，改动时需两边同步。

export type DatabaseStatus = 'connected' | 'unreachable' | 'not-configured';

export interface HealthPayload {
  status: 'ok';
  service: string;
  version: string;
  timestamp: string;
  uptime: number;
  database: DatabaseStatus;
}

/** 新增玩法时在此追加 id，并在 games/registry.ts 补上对应页面。 */
export type GameId = 'blackjack' | 'running-fast' | 'doudizhu';

export interface GameDescriptor {
  id: GameId;
  name: string;
  subtitle: string;
  description: string;
  players: string;
  status: 'available' | 'planned';
}

export type CardRank = '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'A';
export type CardSuit = 'spade' | 'heart' | 'diamond' | 'club';
export type JokerRank = 'small-joker' | 'big-joker';

export interface Card {
  id: string;
  rank: CardRank;
  suit: CardSuit;
}

export interface RulesDisplayOrder {
  readonly ranks: readonly CardRank[];
  readonly suits: readonly CardSuit[];
  readonly jokers?: readonly JokerRank[];
}

export interface GameRulesPayload {
  gameId: string;
  name: string;
  summary: string;
  rules: string[];
  status: 'rules-only' | 'playable';
  displayOrder: RulesDisplayOrder;
}

export type GameOutcome = 'win' | 'lose' | 'draw';

export interface GameRecordSummary {
  id: string;
  gameId: string;
  result: GameOutcome | 'aborted';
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
