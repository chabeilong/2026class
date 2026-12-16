// 必须最先执行：在模块装配前把 .env 载入 process.env
import './common/config/load-env';

import type { INestApplication } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';
import { resolveAppRuntimeOptions } from './common/config/app-options';

export interface CreateAppOptions {
  /** E2E 关闭 Nest 自身日志，避免启动日志淹没测试输出 */
  readonly silent?: boolean;
}

/**
 * 生产启动与 E2E 共用的应用装配。
 *
 * 抽出来的原因：如果测试自己再写一份前缀 / 校验管道 / CORS，验证的就不是生产装配，
 * 绿色结果也就不能代表真实入口的行为。
 */
export async function createApp(options: CreateAppOptions = {}): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule, {
    logger: options.silent === true ? false : ['log', 'error', 'warn'],
  });

  const { corsOrigins } = resolveAppRuntimeOptions();

  app.setGlobalPrefix('api');
  app.enableCors({ origin: [...corsOrigins], credentials: true });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  return app;
}
