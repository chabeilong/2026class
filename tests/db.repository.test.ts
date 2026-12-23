import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { type AppDatabase, openDatabase } from '../src/main/db/client';
import { runMigrations } from '../src/main/db/migrate';
import { MiaoRepository } from '../src/main/db/repository';
import { DEFAULT_SETTINGS } from '../src/shared/constants';

const WASM_PATH = join(process.cwd(), 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm');
const openDatabases: AppDatabase[] = [];

async function createContext(): Promise<{
  database: AppDatabase;
  repository: MiaoRepository;
  migrationResult: ReturnType<typeof runMigrations>;
}> {
  const { database } = await openDatabase({ wasmPath: WASM_PATH });
  openDatabases.push(database);
  const migrationResult = runMigrations(database);
  const repository = new MiaoRepository(database);
  return { database, repository, migrationResult };
}

afterEach(() => {
  for (const database of openDatabases.splice(0)) {
    database.close();
  }
});

describe('数据库迁移与表结构', () => {
  it('迁移幂等执行并创建全部表', async () => {
    const { database, repository, migrationResult } = await createContext();

    expect(migrationResult.appliedVersions).toEqual([1]);
    expect(migrationResult.currentVersion).toBe(1);

    const secondRun = runMigrations(database);
    expect(secondRun.appliedVersions).toEqual([]);
    expect(secondRun.currentVersion).toBe(1);

    const tableNames = database
      .query("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .map((row) => row.name);
    expect(tableNames).toEqual(
      expect.arrayContaining([
        'schema_migrations',
        'usage_daily',
        'reminder_log',
        'app_settings',
        'window_state',
      ]),
    );

    const migrationRows = database.query('SELECT version FROM schema_migrations');
    expect(migrationRows).toHaveLength(1);
    expect(migrationRows[0]?.version).toBe(1);

    expect(repository.getSettings()).toEqual(DEFAULT_SETTINGS);
    expect(repository.getWindowPosition()).toBeNull();
  });
});

describe('usage_daily 读写', () => {
  it('累加活跃秒数并忽略非法增量', async () => {
    const { repository } = await createContext();
    const timestamp = '2026-12-23T02:00:00.000Z';

    repository.addActiveSeconds('2026-12-23', 30, timestamp);
    repository.addActiveSeconds('2026-12-23', 45.9, timestamp);
    repository.addActiveSeconds('2026-12-23', 0, timestamp);
    repository.addActiveSeconds('2026-12-23', -10, timestamp);
    repository.addActiveSeconds('2026-12-23', Number.NaN, timestamp);

    const day = repository.getUsageDay('2026-12-23');
    expect(day).toEqual({
      dateKey: '2026-12-23',
      activeSeconds: 75,
      reminderCount: 0,
      updatedAt: timestamp,
    });
    expect(repository.getUsageDay('2026-12-24')).toBeNull();
  });

  it('按区间与最近天数查询并保持顺序', async () => {
    const { repository } = await createContext();
    repository.addActiveSeconds('2026-12-20', 10);
    repository.addActiveSeconds('2026-12-21', 20);
    repository.addActiveSeconds('2026-12-23', 40);
    repository.addActiveSeconds('2026-12-24', 50);

    const range = repository.getUsageDays('2026-12-21', '2026-12-23');
    expect(range.map((day) => day.dateKey)).toEqual(['2026-12-21', '2026-12-23']);
    expect(range.map((day) => day.activeSeconds)).toEqual([20, 40]);

    const recent = repository.getRecentUsageDays('2026-12-23', 2);
    expect(recent.map((day) => day.dateKey)).toEqual(['2026-12-23', '2026-12-21']);
    expect(recent.map((day) => day.activeSeconds)).toEqual([40, 20]);
  });
});

describe('reminder_log 与提醒计数', () => {
  it('仅 shown 增加当日提醒计数，所有动作写入流水', async () => {
    const { repository } = await createContext();
    const ts = '2026-12-23T03:00:00.000Z';

    repository.recordReminder('2026-12-23', 'shown', ts);
    repository.recordReminder('2026-12-23', 'shown', ts);
    repository.recordReminder('2026-12-23', 'snoozed', ts);
    repository.recordReminder('2026-12-23', 'dismissed', ts);

    const day = repository.getUsageDay('2026-12-23');
    expect(day?.reminderCount).toBe(2);
    expect(day?.activeSeconds).toBe(0);

    const log = repository.getReminderLog('2026-12-23');
    expect(log.map((item) => item.action)).toEqual(['shown', 'shown', 'snoozed', 'dismissed']);
    expect(log.every((item) => item.triggeredAt === ts)).toBe(true);
    expect(repository.getReminderLog('2026-12-24')).toEqual([]);
  });
});

describe('app_settings 读写与校验', () => {
  it('保存自定义设置并读回一致', async () => {
    const { repository } = await createContext();
    const custom = {
      reminderMinutes: 30,
      snoozeMinutes: 10,
      idleResetSeconds: 120,
      launchAtLogin: true,
      alwaysOnTop: false,
      petScale: 1.25,
      soundEnabled: false,
      paused: true,
    };

    expect(repository.saveSettings(custom, '2026-12-23T04:00:00.000Z')).toEqual(custom);
    expect(repository.getSettings()).toEqual(custom);
  });

  it('保存非法设置时抛出校验错误且不覆盖旧值', async () => {
    const { repository } = await createContext();
    const custom = { ...DEFAULT_SETTINGS, reminderMinutes: 30 };
    repository.saveSettings(custom);

    expect(() => repository.saveSettings({ ...DEFAULT_SETTINGS, reminderMinutes: 5 })).toThrow();
    expect(() => repository.saveSettings({ ...DEFAULT_SETTINGS, petScale: 3 })).toThrow();
    expect(repository.getSettings()).toEqual(custom);
  });
});

describe('window_state 任意坐标', () => {
  it('保存、覆盖并读取任意整数坐标（含负坐标）', async () => {
    const { repository } = await createContext();

    expect(repository.getWindowPosition()).toBeNull();
    expect(repository.saveWindowPosition({ x: -500, y: 1200 })).toEqual({ x: -500, y: 1200 });
    expect(repository.getWindowPosition()).toEqual({ x: -500, y: 1200 });

    repository.saveWindowPosition({ x: 123456, y: -9876 });
    expect(repository.getWindowPosition()).toEqual({ x: 123456, y: -9876 });
  });

  it('拒绝非整数坐标', async () => {
    const { repository } = await createContext();
    expect(() => repository.saveWindowPosition({ x: 1.5, y: 0 })).toThrow();
    expect(repository.getWindowPosition()).toBeNull();
  });
});
