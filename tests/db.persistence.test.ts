import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { type AppDatabase, openDatabase } from '../src/main/db/client';
import { runMigrations } from '../src/main/db/migrate';
import { MiaoRepository } from '../src/main/db/repository';
import { DEFAULT_SETTINGS } from '../src/shared/constants';

const WASM_PATH = join(process.cwd(), 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm');
const openDatabases: AppDatabase[] = [];
const tempDirs: string[] = [];

function createDatabasePath(): string {
  const dir = mkdtempSync(join(tmpdir(), 'miao-time-'));
  tempDirs.push(dir);
  return join(dir, 'miao-time.db');
}

function trackDatabase(database: AppDatabase): AppDatabase {
  openDatabases.push(database);
  return database;
}

afterEach(() => {
  for (const database of openDatabases.splice(0)) {
    database.close();
  }
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe('数据库文件持久化', () => {
  it('原子写入文件，重新打开后恢复全部数据', async () => {
    const filePath = createDatabasePath();
    const first = await openDatabase({ filePath, wasmPath: WASM_PATH });
    expect(first.recoveredFromCorruption).toBe(false);
    const firstDb = trackDatabase(first.database);
    expect(runMigrations(firstDb).appliedVersions).toEqual([1, 2, 3]);
    const firstRepo = new MiaoRepository(firstDb);

    firstRepo.addActiveSeconds('2026-12-22', 60, '2026-12-22T02:00:00.000Z');
    firstRepo.addActiveSeconds('2026-12-23', 120, '2026-12-23T02:00:00.000Z');
    firstRepo.recordReminder('2026-12-23', 'shown', '2026-12-23T02:30:00.000Z');
    firstRepo.recordReminder('2026-12-23', 'snoozed', '2026-12-23T02:31:00.000Z');
    const customSettings = {
      ...DEFAULT_SETTINGS,
      reminderMinutes: 30,
      snoozeMinutes: 10,
      petScale: 1.25,
      petAppearance: 'white' as const,
      soundEnabled: false,
      launchAtLogin: true,
      alwaysOnTop: false,
      paused: true,
    };
    firstRepo.saveSettings(customSettings, '2026-12-23T03:00:00.000Z');
    firstRepo.saveWindowPosition({ x: -320, y: 1500 }, '2026-12-23T03:01:00.000Z');
    firstRepo.saveRuntimeState(180, '2026-12-23T03:02:00.000Z');
    firstRepo.persist();

    expect(existsSync(filePath)).toBe(true);
    expect(existsSync(`${filePath}.tmp`)).toBe(false);
    firstDb.close();

    const second = await openDatabase({ filePath, wasmPath: WASM_PATH });
    const secondDb = trackDatabase(second.database);
    expect(second.recoveredFromCorruption).toBe(false);
    const secondMigration = runMigrations(secondDb);
    expect(secondMigration.appliedVersions).toEqual([]);
    expect(secondMigration.currentVersion).toBe(3);

    const secondRepo = new MiaoRepository(secondDb);
    expect(secondRepo.getUsageDay('2026-12-23')).toMatchObject({
      activeSeconds: 120,
      reminderCount: 1,
    });
    expect(secondRepo.getUsageDay('2026-12-22')?.activeSeconds).toBe(60);
    expect(secondRepo.getSettings()).toEqual(customSettings);
    expect(secondRepo.getWindowPosition()).toEqual({ x: -320, y: 1500 });
    expect(secondRepo.getRuntimeState()).toEqual({
      continuousActiveSeconds: 180,
      updatedAt: '2026-12-23T03:02:00.000Z',
    });
    expect(secondRepo.getReminderLog('2026-12-23').map((item) => item.action)).toEqual([
      'shown',
      'snoozed',
    ]);
  });

  it('内存数据库 persist 不创建文件且不报错', async () => {
    const opened = await openDatabase({ wasmPath: WASM_PATH });
    const database = trackDatabase(opened.database);
    runMigrations(database);
    const repository = new MiaoRepository(database);
    repository.addActiveSeconds('2026-12-23', 10);
    expect(() => repository.persist()).not.toThrow();
    expect(repository.getUsageDay('2026-12-23')?.activeSeconds).toBe(10);
  });
});

describe('损坏数据库恢复', () => {
  it('损坏文件备份为 .bak 并用空库重建', async () => {
    const filePath = createDatabasePath();
    const corruptContent = Buffer.from('this is not a valid sqlite database file');
    writeFileSync(filePath, corruptContent);

    const opened = await openDatabase({ filePath, wasmPath: WASM_PATH });
    const database = trackDatabase(opened.database);
    expect(opened.recoveredFromCorruption).toBe(true);

    const backupPath = `${filePath}.bak`;
    expect(existsSync(backupPath)).toBe(true);
    expect(readFileSync(backupPath).equals(corruptContent)).toBe(true);

    const migrationResult = runMigrations(database);
    expect(migrationResult.appliedVersions).toEqual([1, 2, 3]);
    const repository = new MiaoRepository(database);
    repository.saveWindowPosition({ x: 42, y: -43 });
    repository.persist();
    database.close();

    const reopened = await openDatabase({ filePath, wasmPath: WASM_PATH });
    const reopenedDb = trackDatabase(reopened.database);
    expect(reopened.recoveredFromCorruption).toBe(false);
    runMigrations(reopenedDb);
    const reopenedRepo = new MiaoRepository(reopenedDb);
    expect(reopenedRepo.getWindowPosition()).toEqual({ x: 42, y: -43 });
  });

  it('已有旧 .bak 时覆盖备份而不是失败', async () => {
    const filePath = createDatabasePath();
    writeFileSync(`${filePath}.bak`, Buffer.from('older backup'));
    writeFileSync(filePath, Buffer.from('bad data'));

    const opened = await openDatabase({ filePath, wasmPath: WASM_PATH });
    trackDatabase(opened.database);
    expect(opened.recoveredFromCorruption).toBe(true);
    expect(readFileSync(`${filePath}.bak`, 'utf8')).toBe('bad data');
  });
});
