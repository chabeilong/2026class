import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { resolveServiceVersion } from '../config/app-options';

export type DatabaseStatus = 'connected' | 'unreachable' | 'not-configured';

export interface HealthPayload {
  status: 'ok';
  service: string;
  version: string;
  timestamp: string;
  uptime: number;
  database: DatabaseStatus;
}

@Injectable()
export class HealthService {
  constructor(
    // 未配置数据库时 TypeOrmModule 未注册，这里允许注入为空
    @Optional() @InjectDataSource() private readonly dataSource?: DataSource,
  ) {}

  async check(): Promise<HealthPayload> {
    return {
      status: 'ok',
      service: 'poker-playground-backend',
      version: resolveServiceVersion(),
      timestamp: new Date().toISOString(),
      uptime: Math.round(process.uptime()),
      database: await this.probeDatabase(),
    };
  }

  private async probeDatabase(): Promise<DatabaseStatus> {
    if (!this.dataSource) {
      return 'not-configured';
    }

    try {
      await this.dataSource.query('SELECT 1');
      return 'connected';
    } catch {
      return 'unreachable';
    }
  }
}
