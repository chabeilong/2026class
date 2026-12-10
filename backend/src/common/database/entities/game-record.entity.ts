import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import type { GameResult } from '../../contracts/game-record';
import { GAME_RESULTS } from '../../contracts/game-record';
import { PlayerEntity } from './player.entity';

export type { GameResult } from '../../contracts/game-record';
export { GAME_RESULTS } from '../../contracts/game-record';

/** 对局记录：一局结束后写入一条，供战绩统计与复盘使用 */
@Entity({ name: 'game_record' })
@Index('idx_game_record_player_game_time', ['playerId', 'gameId', 'createdAt'])
@Index('idx_game_record_created_at', ['createdAt'])
export class GameRecordEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id!: string;

  @Column({ name: 'player_id', type: 'bigint', unsigned: true })
  playerId!: string;

  /** blackjack / running-fast */
  @Column({ name: 'game_id', type: 'varchar', length: 32 })
  gameId!: string;

  @Column({ type: 'enum', enum: GAME_RESULTS })
  result!: GameResult;

  /** 结束局面快照，用于复盘；结构随玩法不同而不同 */
  @Column({ type: 'json', nullable: true })
  detail!: Record<string, unknown> | null;

  @Column({ name: 'duration_ms', type: 'int', unsigned: true, nullable: true })
  durationMs!: number | null;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt!: Date;

  @ManyToOne(() => PlayerEntity, { onDelete: 'RESTRICT', onUpdate: 'RESTRICT' })
  @JoinColumn({ name: 'player_id' })
  player!: PlayerEntity;
}
