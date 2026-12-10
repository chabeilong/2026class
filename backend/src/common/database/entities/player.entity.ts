import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * 玩家。
 *
 * 首期为单机单人模式，表里只有一条「本机玩家」占位记录，
 * 由迁移脚本写入；引入登录体系后再补账号相关字段。
 */
@Entity({ name: 'player' })
export class PlayerEntity {
  /** MySQL BIGINT UNSIGNED，TypeORM 以字符串返回，避免超出 JS number 精度 */
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id!: string;

  @Column({ type: 'varchar', length: 32, unique: true })
  nickname!: string;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt!: Date;
}
