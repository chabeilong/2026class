import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import dotenv from 'dotenv';

/**
 * 在 Nest 模块装配之前把 .env 读进 process.env。
 *
 * 原因：DatabaseModule 需要在「模块注册阶段」就判断数据库是否已配置，
 * 而 ConfigModule 的配置要等依赖注入容器启动后才可用，时机太晚。
 * 该文件被 main.ts 和 database.module.ts 首行导入，重复导入不会重复执行。
 */
const envFiles: Array<{ file: string; override: boolean }> = [
  { file: '.env', override: false },
  { file: '.env.local', override: true },
];

for (const { file, override } of envFiles) {
  const filePath = resolve(process.cwd(), file);
  if (existsSync(filePath)) {
    dotenv.config({ path: filePath, override });
  }
}
