import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { type AppDatabase, openDatabase } from '../src/main/db/client';
import { runMigrations } from '../src/main/db/migrate';
import { MiaoRepository } from '../src/main/db/repository';
import { TrackerService } from '../src/main/services/tracker-service';
import { DEFAULT_SETTINGS } from '../src/shared/constants';

const WASM_PATH = join(process.cwd(), 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm');
const openedDatabases: AppDatabase[] = [];
const tempDirs: string[] = [];

afterEach(() => {
  for (const database of openedDatabases.splice(0)) {
    database.close();
  }
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

async function openService(
  filePath: string,
  clock: () => number,
): Promise<{ database: AppDatabase; repository: MiaoRepository; service: TrackerService }> {
  const opened = await openDatabase({ filePath, wasmPath: WASM_PATH });
  openedDatabases.push(opened.database);
  runMigrations(opened.database);
  const repository = new MiaoRepository(opened.database);
  const service = new TrackerService({
    repository,
    power: { getIdleTimeSeconds: () => 0 },
    notifier: { notifyReminder: () => undefined },
    broadcaster: {
      broadcastSnapshot: () => undefined,
      broadcastSettings: () => undefined,
    },
    clock,
  });
  return { database: opened.database, repository, service };
}

function makeTempFilePath(): string {
  const root = mkdtempSync(join(tmpdir(), 'miao-restart-'));
  tempDirs.push(root);
  return join(root, 'miao-time.db');
}

describe('退出后重新打开时间连续', () => {
  it('关闭期间的真实时间会继续扣减倒计时，而不是重置或暂停', async () => {
    const filePath = makeTempFilePath();
    const start = new Date(2026, 11, 24, 10, 0, 0).getTime();

    let now = start;
    const first = await openService(filePath, () => now);
    first.service.sample(now);
    now = start + 5000;
    first.service.sample(now);
    now = start + 10_000;
    first.service.sample(now);
    first.service.flush(now);
    first.database.close();

    now = start + 20_000;
    const second = await openService(filePath, () => now);
    const resumed = second.service.getSnapshot(now);
    expect(resumed.todayActiveSeconds).toBe(10);
    expect(resumed.continuousActiveSeconds).toBe(20);
    expect(resumed.nextReminderInSeconds).toBe(45 * 60 - 20);
    second.service.flush(now);
    second.database.close();

    now = start + 400_000;
    const third = await openService(filePath, () => now);
    const afterLongGap = third.service.getSnapshot(now);
    expect(afterLongGap.todayActiveSeconds).toBe(10);
    expect(afterLongGap.continuousActiveSeconds).toBe(20 + 380);
    expect(afterLongGap.nextReminderInSeconds).toBe(45 * 60 - 400);
    third.database.close();
  });

  it('复现用户场景：剩余 43\'27" 退出，5 分钟后重开剩余 38\'27"', async () => {
    const filePath = makeTempFilePath();
    const start = new Date(2026, 11, 24, 10, 0, 0).getTime();
    const remainingAtExit = 43 * 60 + 27;

    const saved = await openService(filePath, () => start);
    saved.repository.saveRuntimeState(45 * 60 - remainingAtExit, new Date(start).toISOString());
    saved.repository.persist();
    saved.database.close();

    const now = start + 5 * 60 * 1000;
    const reopened = await openService(filePath, () => now);
    const resumed = reopened.service.getSnapshot(now);
    expect(resumed.continuousActiveSeconds).toBe(45 * 60 - remainingAtExit + 5 * 60);
    expect(resumed.nextReminderInSeconds).toBe(38 * 60 + 27);
    reopened.database.close();
  });

  it('暂停状态下重启保留连续活跃，恢复选择继续时接着上次剩余时间', async () => {
    const filePath = makeTempFilePath();
    const start = new Date(2026, 11, 24, 10, 0, 0).getTime();

    let now = start;
    const first = await openService(filePath, () => now);
    first.service.sample(now);
    now = start + 5000;
    first.service.sample(now);
    first.service.saveSettings({ ...DEFAULT_SETTINGS, paused: true }, start + 6000);
    first.database.close();

    now = start + 60_000;
    const reopened = await openService(filePath, () => now);
    const pausedSnapshot = reopened.service.getSnapshot(now);
    expect(pausedSnapshot.paused).toBe(true);
    expect(pausedSnapshot.continuousActiveSeconds).toBe(5);
    expect(pausedSnapshot.todayActiveSeconds).toBe(5);

    reopened.service.saveSettings({ ...DEFAULT_SETTINGS, paused: false }, now, {
      keepContinuousOnResume: true,
    });
    reopened.service.sample(now);
    now = start + 65_000;
    const resumed = reopened.service.sample(now);
    expect(resumed.todayActiveSeconds).toBe(10);
    expect(resumed.continuousActiveSeconds).toBe(10);
    reopened.database.close();
  });

  it('关闭时间跨过整个提醒间隔时按周期继续推进倒计时', async () => {
    const filePath = makeTempFilePath();
    const start = new Date(2026, 11, 24, 10, 0, 0).getTime();
    const saved = await openService(filePath, () => start);
    saved.repository.saveRuntimeState(10 * 60, new Date(start).toISOString());
    saved.repository.persist();
    saved.database.close();

    const now = start + 50 * 60 * 1000;
    const reopened = await openService(filePath, () => now);
    const resumed = reopened.service.getSnapshot(now);
    // 10min + 50min = 60min，按 45min 周期取模为 15min 连续活跃，剩余 30min
    expect(resumed.continuousActiveSeconds).toBe(15 * 60);
    expect(resumed.nextReminderInSeconds).toBe(30 * 60);
    reopened.database.close();
  });
});
