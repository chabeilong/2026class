import { Injectable, Logger, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';

import type {
  GameRecordListPayload,
  GameResult,
  GameStatsPayload,
  RecordGameResultInput,
} from '../common/contracts';
import { GameRecordEntity } from '../common/database/entities/game-record.entity';
import { PlayerEntity } from '../common/database/entities/player.entity';

export type {
  GameRecordListPayload,
  GameRecordSummary,
  GameStatsPayload,
  RecordGameResultInput,
} from '../common/contracts';

export const LOCAL_PLAYER_NICKNAME = '本机玩家';

@Injectable()
export class GameRecordService {
  private readonly logger = new Logger(GameRecordService.name);

  constructor(
    // 未配置数据库时不注册 TypeOrmModule，这里允许注入为空并保持占位行为。
    @Optional()
    @InjectRepository(GameRecordEntity)
    private readonly records?: Repository<GameRecordEntity>,
    @Optional() @InjectRepository(PlayerEntity) private readonly players?: Repository<PlayerEntity>,
  ) {}

  async findRecent(limit = 20): Promise<GameRecordListPayload> {
    if (!this.records) {
      return { items: [], total: 0, persisted: false };
    }

    const [rows, total] = await this.records.findAndCount({
      order: { createdAt: 'DESC' },
      take: limit,
    });

    return {
      items: rows.map((row) => ({
        id: row.id,
        gameId: row.gameId,
        result: row.result,
        playedAt: row.createdAt.toISOString(),
      })),
      total,
      persisted: true,
    };
  }

  async getStats(gameId: string): Promise<GameStatsPayload> {
    if (!this.records || !this.players) {
      return { gameId, wins: 0, losses: 0, draws: 0, total: 0, persisted: false };
    }

    const player = await this.players.findOne({ where: { nickname: LOCAL_PLAYER_NICKNAME } });
    if (!player) {
      return { gameId, wins: 0, losses: 0, draws: 0, total: 0, persisted: false };
    }

    const records = this.records;
    const countByResult = async (result: GameResult): Promise<number> =>
      records.count({ where: { playerId: player.id, gameId, result } });

    const [wins, losses, draws] = await Promise.all([
      countByResult('win'),
      countByResult('lose'),
      countByResult('draw'),
    ]);

    return { gameId, wins, losses, draws, total: wins + losses + draws, persisted: true };
  }

  async recordResult(input: RecordGameResultInput): Promise<boolean> {
    if (!this.records || !this.players) return false;

    const player = await this.players.findOne({ where: { nickname: LOCAL_PLAYER_NICKNAME } });
    if (!player) {
      this.logger.warn(`未找到「${LOCAL_PLAYER_NICKNAME}」玩家记录，本局战绩未落库`);
      return false;
    }

    await this.records.save(
      this.records.create({
        playerId: player.id,
        gameId: input.gameId,
        result: input.result,
        detail: input.detail,
        durationMs: input.durationMs,
      }),
    );

    return true;
  }
}
