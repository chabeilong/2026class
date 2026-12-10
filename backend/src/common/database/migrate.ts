// 首行载入 .env：脚本在 Nest 容器之外运行，配置只能从环境变量读
import '../config/load-env';

import { Logger } from '@nestjs/common';

import { AppDataSource } from './data-source';
import { REQUIRED_DB_ENV_KEYS } from './database.module';

const logger = new Logger('Migrate');

const TARGET_TABLES = ['player', 'game_record'];

interface TableRow {
  table_name: string;
}

interface MigrationRow {
  name: string;
}

/** 已执行过的迁移名；migrations 表由 TypeORM 首次执行时创建，此时可能还不存在 */
async function loadAppliedMigrations(): Promise<string[]> {
  const rows = await AppDataSource.query<TableRow[]>(
    "SELECT table_name AS table_name FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'migrations'",
  );
  if (rows.length === 0) {
    return [];
  }
  const applied = await AppDataSource.query<MigrationRow[]>('SELECT name FROM migrations');
  return applied.map((row) => row.name);
}

/** 把驱动层错误翻译成可操作的中文提示，避免只抛一串英文堆栈 */
function describeDbError(error: unknown): string {
  const { code, message } = error as { code?: string; message?: string };
  switch (code) {
    case 'ER_BAD_DB_ERROR':
      return `数据库 ${process.env.DB_NAME} 不存在。请先执行：CREATE DATABASE ${process.env.DB_NAME} DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`;
    case 'ER_ACCESS_DENIED_ERROR':
      return `账号 ${process.env.DB_USER} 认证失败。注意 'user'@'localhost' 与 'user'@'127.0.0.1' 在 MySQL 中是两个不同账号。`;
    case 'ECONNREFUSED':
      return `无法连接 ${process.env.DB_HOST}:${process.env.DB_PORT}，MySQL 实例可能未启动。`;
    default:
      return message ?? String(error);
  }
}

async function main(): Promise<void> {
  const missing = REQUIRED_DB_ENV_KEYS.filter(
    (key) => (process.env[key] ?? '').trim().length === 0,
  );
  if (missing.length > 0) {
    logger.error(`数据库未配置，缺少 ${missing.join(' / ')}。请补全 backend/.env 后重试。`);
    process.exitCode = 1;
    return;
  }

  await AppDataSource.initialize();
  logger.log(`已连接 ${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`);

  try {
    const existing = await AppDataSource.query<TableRow[]>(
      `SELECT table_name AS table_name FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name IN (${TARGET_TABLES.map((name) => `'${name}'`).join(', ')})`,
    );
    const applied = await loadAppliedMigrations();

    // 表已存在却没有迁移记录 = 表结构被手工创建过，与迁移脚本的状态已偏离
    if (existing.length > 0 && applied.length === 0) {
      logger.error(
        `检测到 ${existing.map((row) => row.table_name).join('、')} 已存在，但 migrations 表中没有任何记录。`,
      );
      logger.error('说明这些表不是由迁移脚本创建的，为避免覆盖已有数据已中止。');
      logger.error('请人工核对表结构后，手工把该迁移标记为已执行，再重试。');
      process.exitCode = 1;
      return;
    }

    const executed = await AppDataSource.runMigrations({ transaction: 'each' });
    if (executed.length === 0) {
      logger.log('没有待执行的迁移，数据库已是最新。');
    } else {
      for (const migration of executed) {
        logger.log(`已执行迁移：${migration.name}`);
      }
    }

    const tables = await AppDataSource.query<TableRow[]>(
      'SELECT table_name AS table_name FROM information_schema.tables WHERE table_schema = DATABASE() ORDER BY table_name',
    );
    logger.log(`当前库内表：${tables.map((row) => row.table_name).join('、')}`);
  } finally {
    await AppDataSource.destroy();
  }
}

void main().catch((error: unknown) => {
  logger.error(`迁移失败：${describeDbError(error)}`);
  process.exitCode = 1;
});
