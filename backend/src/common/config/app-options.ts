/**
 * 启动期配置的唯一读取点。
 *
 * 为什么单独抽出来：生产启动（main.ts）与 E2E 装配（app-factory.ts）必须消费
 * 同一份配置，否则测试验证的就不是真实启动行为。原始环境变量只在配置层读取。
 */
export interface AppRuntimeOptions {
  readonly port: number;
  readonly corsOrigins: readonly string[];
}

const DEFAULT_PORT = 3000;
const DEFAULT_CORS_ORIGIN = 'http://localhost:5173';

const DEFAULT_VERSION = '0.1.0';

/**
 * 版本号属于构建期元数据，由 npm 注入；直接用 node 启动时不存在，回落到默认值。
 * 放在配置层读取，避免业务服务（如健康检查）自己碰 process.env。
 */
export function resolveServiceVersion(): string {
  return process.env.npm_package_version ?? DEFAULT_VERSION;
}

export function resolveAppRuntimeOptions(): AppRuntimeOptions {
  return {
    port: Number(process.env.PORT ?? DEFAULT_PORT),
    corsOrigins: (process.env.CORS_ORIGIN ?? DEFAULT_CORS_ORIGIN)
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  };
}
