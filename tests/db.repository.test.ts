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

    expect(migrationResult.appliedVersions).toEqual([1, 2, 3]);
    expect(migrationResult.currentVersion).toBe(3);

    const secondRun = runMigrations(database);
    expect(secondRun.appliedVersions).toEqual([]);
    expect(secondRun.currentVersion).toBe(3);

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
        'runtime_state',
      ]),
    );

    const migrationRows = database.query('SELECT version FROM schema_migrations ORDER BY version');
    expect(migrationRows.map((row) => row.version)).toEqual([1, 2, 3]);

    expect(repository.getSettings()).toEqual(DEFAULT_SETTINGS);
    expect(repository.getSettings().launchAtLogin).toBe(true);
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
      petAppearance: 'black' as const,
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

describe('runtime_state 读写', () => {
  it('保存并读取连续活跃秒数，非法值归零', async () => {
    const { repository } = await createContext();
    expect(repository.getRuntimeState()?.continuousActiveSeconds).toBe(0);

    const ts = '2026-12-23T06:00:00.000Z';
    repository.saveRuntimeState(125.9, ts);
    expect(repository.getRuntimeState()).toEqual({ continuousActiveSeconds: 125, updatedAt: ts });

    repository.saveRuntimeState(-5, ts);
    expect(repository.getRuntimeState()?.continuousActiveSeconds).toBe(0);
    repository.saveRuntimeState(Number.NaN, ts);
    expect(repository.getRuntimeState()?.continuousActiveSeconds).toBe(0);
  });
});

describe('迁移 v2 兼容旧库', () => {
  it('已有旧设置行时开启默认开机自启并保留其他自定义值', async () => {
    const { database } = await openDatabase({ wasmPath: WASM_PATH });
    openDatabases.push(database);
    database.exec(
      'CREATE TABLE schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);',
    );
    database.run('INSERT INTO schema_migrations (version, applied_at) VALUES (1, ?)', [
      '2026-12-23T00:00:00.000Z',
    ]);
    database.exec(`
      CREATE TABLE usage_daily (date_key TEXT PRIMARY KEY, active_seconds INTEGER NOT NULL DEFAULT 0 CHECK (active_seconds >= 0), reminder_count INTEGER NOT NULL DEFAULT 0 CHECK (reminder_count >= 0), updated_at TEXT NOT NULL);
      CREATE TABLE reminder_log (id INTEGER PRIMARY KEY AUTOINCREMENT, date_key TEXT NOT NULL, triggered_at TEXT NOT NULL, action TEXT NOT NULL CHECK (action IN ('shown', 'snoozed', 'dismissed')));
      CREATE TABLE app_settings (id INTEGER PRIMARY KEY CHECK (id = 1), reminder_minutes INTEGER NOT NULL DEFAULT 45 CHECK (reminder_minutes BETWEEN 10 AND 180), snooze_minutes INTEGER NOT NULL DEFAULT 5 CHECK (snooze_minutes BETWEEN 1 AND 60), idle_reset_seconds INTEGER NOT NULL DEFAULT 300 CHECK (idle_reset_seconds BETWEEN 60 AND 3600), launch_at_login INTEGER NOT NULL DEFAULT 0 CHECK (launch_at_login IN (0, 1)), always_on_top INTEGER NOT NULL DEFAULT 1 CHECK (always_on_top IN (0, 1)), pet_scale REAL NOT NULL DEFAULT 1 CHECK (pet_scale BETWEEN 0.5 AND 2), sound_enabled INTEGER NOT NULL DEFAULT 1 CHECK (sound_enabled IN (0, 1)), paused INTEGER NOT NULL DEFAULT 0 CHECK (paused IN (0, 1)), updated_at TEXT NOT NULL);
      CREATE TABLE window_state (id INTEGER PRIMARY KEY CHECK (id = 1), x INTEGER, y INTEGER, updated_at TEXT NOT NULL);
      INSERT INTO app_settings (id, reminder_minutes, launch_at_login, updated_at) VALUES (1, 60, 0, '2026-12-23T00:00:00.000Z');
    `);

    const result = runMigrations(database);
    expect(result.appliedVersions).toEqual([2, 3]);
    const repository = new MiaoRepository(database);
    expect(repository.getSettings().launchAtLogin).toBe(true);
    expect(repository.getSettings().reminderMinutes).toBe(60);
    expect(repository.getSettings().petAppearance).toBe('orange');
    expect(repository.getRuntimeState()?.continuousActiveSeconds).toBe(0);
  });

  it('迁移 v3 为 v2 旧库补充默认形象并保留已保存设置', async () => {
    const { database } = await openDatabase({ wasmPath: WASM_PATH });
    openDatabases.push(database);
    database.exec(
      'CREATE TABLE schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);',
    );
    database.run('INSERT INTO schema_migrations (version, applied_at) VALUES (1, ?), (2, ?)', [
      '2026-12-23T00:00:00.000Z',
      '2026-12-24T00:00:00.000Z',
    ]);
    database.exec(`
      CREATE TABLE usage_daily (date_key TEXT PRIMARY KEY, active_seconds INTEGER NOT NULL DEFAULT 0 CHECK (active_seconds >= 0), reminder_count INTEGER NOT NULL DEFAULT 0 CHECK (reminder_count >= 0), updated_at TEXT NOT NULL);
      CREATE TABLE reminder_log (id INTEGER PRIMARY KEY AUTOINCREMENT, date_key TEXT NOT NULL, triggered_at TEXT NOT NULL, action TEXT NOT NULL CHECK (action IN ('shown', 'snoozed', 'dismissed')));
      CREATE TABLE app_settings (id INTEGER PRIMARY KEY CHECK (id = 1), reminder_minutes INTEGER NOT NULL DEFAULT 45 CHECK (reminder_minutes BETWEEN 10 AND 180), snooze_minutes INTEGER NOT NULL DEFAULT 5 CHECK (snooze_minutes BETWEEN 1 AND 60), idle_reset_seconds INTEGER NOT NULL DEFAULT 300 CHECK (idle_reset_seconds BETWEEN 60 AND 3600), launch_at_login INTEGER NOT NULL DEFAULT 1 CHECK (launch_at_login IN (0, 1)), always_on_top INTEGER NOT NULL DEFAULT 1 CHECK (always_on_top IN (0, 1)), pet_scale REAL NOT NULL DEFAULT 1 CHECK (pet_scale BETWEEN 0.5 AND 2), sound_enabled INTEGER NOT NULL DEFAULT 1 CHECK (sound_enabled IN (0, 1)), paused INTEGER NOT NULL DEFAULT 0 CHECK (paused IN (0, 1)), updated_at TEXT NOT NULL);
      CREATE TABLE window_state (id INTEGER PRIMARY KEY CHECK (id = 1), x INTEGER, y INTEGER, updated_at TEXT NOT NULL);
      CREATE TABLE runtime_state (id INTEGER PRIMARY KEY CHECK (id = 1), continuous_active_seconds INTEGER NOT NULL DEFAULT 0 CHECK (continuous_active_seconds >= 0), updated_at TEXT NOT NULL);
      INSERT INTO app_settings (id, reminder_minutes, snooze_minutes, updated_at) VALUES (1, 60, 10, '2026-12-24T00:00:00.000Z');
      INSERT INTO runtime_state (id, continuous_active_seconds, updated_at) VALUES (1, 90, '2026-12-24T00:00:00.000Z');
    `);

    const result = runMigrations(database);
    expect(result.appliedVersions).toEqual([3]);
    expect(result.currentVersion).toBe(3);
    const repository = new MiaoRepository(database);
    expect(repository.getSettings().petAppearance).toBe('orange');
    expect(repository.getSettings().reminderMinutes).toBe(60);
    expect(repository.getSettings().snoozeMinutes).toBe(10);
    expect(repository.getRuntimeState()?.continuousActiveSeconds).toBe(90);
  });

  it('迁移 v3 在列已存在但版本未记录时不重复执行 ALTER', async () => {
    const { database } = await openDatabase({ wasmPath: WASM_PATH });
    openDatabases.push(database);
    expect(runMigrations(database).appliedVersions).toEqual([1, 2, 3]);
    database.run('DELETE FROM schema_migrations WHERE version = 3');

    const result = runMigrations(database);
    expect(result.appliedVersions).toEqual([3]);
    expect(result.currentVersion).toBe(3);
    expect(new MiaoRepository(database).getSettings().petAppearance).toBe('orange');
  });
});
