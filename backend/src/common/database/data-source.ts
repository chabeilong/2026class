// 先载入 .env：DataSource 在模块加载阶段就读取 process.env
import '../config/load-env';
import 'reflect-metadata';

import { DataSource } from 'typeorm';

import { DATABASE_ENTITIES } from './entities';
import { CreatePlayerAndGameRecord1763424000000 } from './migrations/1763424000000-create-player-and-game-record';

/**
 * 迁移专用 DataSource。
 *
 * 与 DatabaseModule 使用同一套连接参数，但独立于 Nest 容器，
 * 以便脱离应用直接执行迁移。synchronize 恒为 false——表结构只由迁移脚本改动。
 * 实体与迁移均显式声明（不用 glob），保证 src / dist 两条路径行为一致。
 */
export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 3306),
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  charset: 'utf8mb4',
  timezone: '+08:00',
  entities: DATABASE_ENTITIES,
  migrations: [CreatePlayerAndGameRecord1763424000000],
  synchronize: false,
  logging: ['error', 'warn'],
});
