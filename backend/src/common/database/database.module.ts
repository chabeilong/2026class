// 先载入 .env，保证模块注册时能读到数据库配置
import '../config/load-env';

import { DynamicModule, Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { DATABASE_ENTITIES } from './entities';

/** 判断数据库接入是否已具备条件（.env 中缺任一项则视为未配置） */
export const REQUIRED_DB_ENV_KEYS = [
  'DB_HOST',
  'DB_PORT',
  'DB_NAME',
  'DB_USER',
  'DB_PASSWORD',
] as const;

export function isDatabaseConfigured(): boolean {
  return REQUIRED_DB_ENV_KEYS.every((key) => (process.env[key] ?? '').trim().length > 0);
}

/**
 * 数据库模块。
 *
 * 未配置数据库时不注册 TypeOrmModule，服务仍可正常启动，
 * 健康检查会返回 database=not-configured。填好 .env 重启即自动接入。
 */
@Module({})
export class DatabaseModule {
  static forRoot(): DynamicModule {
    if (!isDatabaseConfigured()) {
      Logger.warn(
        `数据库未配置（缺少 ${REQUIRED_DB_ENV_KEYS.join(' / ')}），已跳过 TypeORM 初始化。` +
          '请在 backend/.env 中补全账号密码后重启服务。',
        'DatabaseModule',
      );
      return { module: DatabaseModule };
    }

    return {
      module: DatabaseModule,
      imports: [
        TypeOrmModule.forRootAsync({
          inject: [ConfigService],
          useFactory: (config: ConfigService) => ({
            type: 'mysql' as const,
            host: config.getOrThrow<string>('DB_HOST'),
            port: Number(config.getOrThrow<string>('DB_PORT')),
            username: config.getOrThrow<string>('DB_USER'),
            password: config.getOrThrow<string>('DB_PASSWORD'),
            database: config.getOrThrow<string>('DB_NAME'),
            charset: 'utf8mb4',
            timezone: '+08:00',
            // 显式登记共享实体；后续游戏模块仍可用 forFeature() 追加自己的实体
            entities: DATABASE_ENTITIES,
            autoLoadEntities: true,
            // 表结构变更统一走迁移脚本，默认不自动同步
            synchronize: config.get<string>('DB_SYNCHRONIZE') === 'true',
            retryAttempts: 3,
            retryDelay: 2000,
          }),
        }),
      ],
    };
  }
}
