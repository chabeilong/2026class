// 与具体玩法无关的平台接口：健康检查、大厅目录、规则、战绩。
import { request } from './http';
import type {
  GameDescriptor,
  GameId,
  GameRecordListPayload,
  GameRulesPayload,
  GameStatsPayload,
  HealthPayload,
} from './types';

export const fetchHealth = (): Promise<HealthPayload> => request<HealthPayload>('/health');

export const fetchGames = (): Promise<GameDescriptor[]> => request<GameDescriptor[]>('/games');

export const fetchGameRules = (gameId: GameId): Promise<GameRulesPayload> =>
  request<GameRulesPayload>(`/${gameId}/rules`);

export const fetchGameRecords = (limit = 20): Promise<GameRecordListPayload> =>
  request<GameRecordListPayload>(`/game-records?limit=${limit}`);

export const fetchGameStats = (gameId: GameId): Promise<GameStatsPayload> =>
  request<GameStatsPayload>(`/game-records/stats?gameId=${gameId}`);
