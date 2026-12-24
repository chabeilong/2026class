import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { type AppDatabase, openDatabase } from '../src/main/db/client';
import { runMigrations } from '../src/main/db/migrate';
import { MiaoRepository } from '../src/main/db/repository';
import { TrackerService } from '../src/main/services/tracker-service';
import { DEFAULT_SETTINGS } from '../src/shared/constants';
import type { Settings, TrackerSnapshot } from '../src/shared/types';

const WASM_PATH = join(process.cwd(), 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm');
const openDatabases: AppDatabase[] = [];

interface Harness {
  service: TrackerService;
  repository: MiaoRepository;
  notifications: Array<{ title: string; body: string }>;
  snapshots: TrackerSnapshot[];
  settingsEvents: Settings[];
  setNow: (value: number) => void;
  setIdle: (value: number) => void;
}

async function createHarness(startNow: number): Promise<Harness> {
  const opened = await openDatabase({ wasmPath: WASM_PATH });
  openDatabases.push(opened.database);
  runMigrations(opened.database);
  const repository = new MiaoRepository(opened.database);
  let currentNow = startNow;
  let idleSeconds = 0;
  const notifications: Array<{ title: string; body: string }> = [];
  const snapshots: TrackerSnapshot[] = [];
  const settingsEvents: Settings[] = [];
  const service = new TrackerService({
    repository,
    power: { getIdleTimeSeconds: () => idleSeconds },
    notifier: {
      notifyReminder: (title, body) => {
        notifications.push({ title, body });
      },
    },
    broadcaster: {
      broadcastSnapshot: (snapshot) => {
        snapshots.push(snapshot);
      },
      broadcastSettings: (settings) => {
        settingsEvents.push(settings);
      },
    },
    clock: () => currentNow,
  });
  return {
    service,
    repository,
    notifications,
    snapshots,
    settingsEvents,
    setNow: (value) => {
      currentNow = value;
    },
    setIdle: (value) => {
      idleSeconds = value;
    },
  };
}

afterEach(() => {
  for (const database of openDatabases.splice(0)) {
    database.close();
  }
});

describe('TrackerService 连续活跃与提醒', () => {
  it('连续活跃 45 分钟触发提醒、通知并写入数据库', async () => {
    const start = new Date(2026, 11, 23, 10, 0, 0).getTime();
    const harness = await createHarness(start);
    harness.service.sample(start);

    for (let index = 1; index <= 539; index += 1) {
      const now = start + index * 5000;
      harness.setNow(now);
      const snapshot = harness.service.sample(now);
      expect(snapshot.petState).not.toBe('reminding');
      expect(harness.notifications).toHaveLength(0);
    }

    const triggerNow = start + 540 * 5000;
    harness.setNow(triggerNow);
    const snapshot = harness.service.sample(triggerNow);

    expect(harness.notifications).toHaveLength(1);
    expect(harness.notifications[0]?.title).toBe('喵时提醒');
    expect(harness.notifications[0]?.body).toContain('45');
    expect(snapshot.petState).toBe('reminding');
    expect(snapshot.continuousActiveSeconds).toBe(0);
    expect(snapshot.todayActiveSeconds).toBe(2700);
    expect(snapshot.todayReminderCount).toBe(1);
    expect(snapshot.nextReminderInSeconds).toBe(2700);

    const day = harness.repository.getUsageDay('2026-12-23');
    expect(day?.activeSeconds).toBe(2700);
    expect(day?.reminderCount).toBe(1);
    expect(harness.repository.getReminderLog('2026-12-23').map((item) => item.action)).toEqual([
      'shown',
    ]);
    expect(harness.snapshots.length).toBeGreaterThan(540);
  });

  it('屏幕亮着时即使空闲也计入活跃时长，空闲达到重置阈值只重置连续活跃', async () => {
    const start = new Date(2026, 11, 23, 10, 0, 0).getTime();
    const harness = await createHarness(start);
    harness.service.sample(start);

    harness.setNow(start + 5000);
    const active = harness.service.sample(start + 5000);
    expect(active.todayActiveSeconds).toBe(5);
    expect(active.continuousActiveSeconds).toBe(5);

    harness.setNow(start + 10_000);
    harness.setIdle(60);
    const shortIdle = harness.service.sample(start + 10_000);
    expect(shortIdle.todayActiveSeconds).toBe(10);
    expect(shortIdle.continuousActiveSeconds).toBe(10);

    harness.setNow(start + 15_000);
    harness.setIdle(300);
    const longIdle = harness.service.sample(start + 15_000);
    expect(longIdle.todayActiveSeconds).toBe(15);
    expect(longIdle.continuousActiveSeconds).toBe(0);

    harness.setNow(start + 20_000);
    harness.setIdle(0);
    const resumed = harness.service.sample(start + 20_000);
    expect(resumed.todayActiveSeconds).toBe(20);
    expect(resumed.continuousActiveSeconds).toBe(5);
  });

  it('暂停统计保留连续活跃，恢复时选择继续则接着上次剩余时间，选择重新开始则归零', async () => {
    const start = new Date(2026, 11, 23, 10, 0, 0).getTime();
    const harness = await createHarness(start);
    harness.service.sample(start);

    harness.setNow(start + 5000);
    const active = harness.service.sample(start + 5000);
    expect(active.todayActiveSeconds).toBe(5);
    expect(active.continuousActiveSeconds).toBe(5);

    harness.setNow(start + 6000);
    harness.service.saveSettings({ ...DEFAULT_SETTINGS, paused: true });
    expect(harness.service.getSnapshot(start + 6000).continuousActiveSeconds).toBe(5);

    harness.setNow(start + 11_000);
    const pausedSample = harness.service.sample(start + 11_000);
    expect(pausedSample.todayActiveSeconds).toBe(5);
    expect(pausedSample.continuousActiveSeconds).toBe(5);

    harness.setNow(start + 12_000);
    harness.service.saveSettings({ ...DEFAULT_SETTINGS, paused: false }, start + 12_000, {
      keepContinuousOnResume: true,
    });
    harness.setNow(start + 17_000);
    const continued = harness.service.sample(start + 17_000);
    expect(continued.todayActiveSeconds).toBe(10);
    expect(continued.continuousActiveSeconds).toBe(10);

    harness.setNow(start + 18_000);
    harness.service.saveSettings({ ...DEFAULT_SETTINGS, paused: true }, start + 18_000);
    harness.setNow(start + 23_000);
    const pausedAgain = harness.service.sample(start + 23_000);
    expect(pausedAgain.todayActiveSeconds).toBe(10);
    expect(pausedAgain.continuousActiveSeconds).toBe(10);

    harness.setNow(start + 24_000);
    harness.service.saveSettings({ ...DEFAULT_SETTINGS, paused: false }, start + 24_000, {
      keepContinuousOnResume: false,
    });
    expect(harness.service.getSnapshot(start + 24_000).continuousActiveSeconds).toBe(0);
    harness.setNow(start + 29_000);
    const restarted = harness.service.sample(start + 29_000);
    expect(restarted.todayActiveSeconds).toBe(15);
    expect(restarted.continuousActiveSeconds).toBe(5);
  });

  it('锁屏与休眠事件暂停计时并重置连续活跃', async () => {
    const start = new Date(2026, 11, 23, 10, 0, 0).getTime();
    const harness = await createHarness(start);
    harness.service.sample(start);

    harness.setNow(start + 5000);
    harness.service.sample(start + 5000);

    harness.setNow(start + 6000);
    const locked = harness.service.handleTrackerEvent('lock-screen', start + 6000);
    expect(locked.continuousActiveSeconds).toBe(0);

    harness.setNow(start + 10_000);
    const whileLocked = harness.service.sample(start + 10_000);
    expect(whileLocked.todayActiveSeconds).toBe(5);

    harness.setNow(start + 11_000);
    harness.service.handleTrackerEvent('unlock-screen', start + 11_000);

    harness.setNow(start + 15_000);
    const afterUnlockFirst = harness.service.sample(start + 15_000);
    expect(afterUnlockFirst.todayActiveSeconds).toBe(5);

    harness.setNow(start + 20_000);
    const afterUnlockSecond = harness.service.sample(start + 20_000);
    expect(afterUnlockSecond.todayActiveSeconds).toBe(10);

    harness.setNow(start + 21_000);
    const suspended = harness.service.handleTrackerEvent('suspend', start + 21_000);
    expect(suspended.continuousActiveSeconds).toBe(0);
    harness.setNow(start + 25_000);
    const whileSuspended = harness.service.sample(start + 25_000);
    expect(whileSuspended.todayActiveSeconds).toBe(10);

    harness.setNow(start + 26_000);
    harness.service.handleTrackerEvent('resume', start + 26_000);
    harness.setNow(start + 30_000);
    const afterResume = harness.service.sample(start + 30_000);
    expect(afterResume.todayActiveSeconds).toBe(10);
  });
});

describe('TrackerService 跨天、提醒操作与设置', () => {
  it('跨午夜把活跃时间写入新的日期键', async () => {
    const beforeMidnight = new Date(2026, 11, 23, 23, 59, 50, 0).getTime();
    const afterMidnight = new Date(2026, 11, 24, 0, 0, 0, 0).getTime();
    const harness = await createHarness(beforeMidnight);
    harness.service.sample(beforeMidnight);

    harness.setNow(afterMidnight);
    const snapshot = harness.service.sample(afterMidnight);

    expect(snapshot.todayActiveSeconds).toBe(10);
    expect(harness.repository.getUsageDay('2026-12-23')).toBeNull();
    expect(harness.repository.getUsageDay('2026-12-24')?.activeSeconds).toBe(10);
    const day24 = snapshot.weekDays.find((day) => day.date === '2026-12-24');
    expect(day24?.activeSeconds).toBe(10);
    expect(snapshot.weekActiveSeconds).toBe(10);
  });

  it('稍后提醒与知道啦会记录日志并按预期再次提醒', async () => {
    const start = new Date(2026, 11, 23, 10, 0, 0).getTime();
    const harness = await createHarness(start);
    harness.service.sample(start);

    let triggerNow = start;
    for (let index = 1; index <= 540; index += 1) {
      triggerNow = start + index * 5000;
      harness.setNow(triggerNow);
      harness.service.sample(triggerNow);
    }
    expect(harness.notifications).toHaveLength(1);
    expect(harness.service.getSnapshot(triggerNow).petState).toBe('reminding');

    const snoozeNow = triggerNow + 1000;
    harness.setNow(snoozeNow);
    const snoozed = harness.service.handleSnooze(snoozeNow);
    expect(snoozed.petState).not.toBe('reminding');
    expect(snoozed.nextReminderInSeconds).toBe(300);
    expect(harness.repository.getReminderLog('2026-12-23').map((item) => item.action)).toEqual([
      'shown',
      'snoozed',
    ]);
    expect(harness.repository.getUsageDay('2026-12-23')?.reminderCount).toBe(1);

    let snoozeTriggerNow = triggerNow;
    for (let index = 1; index <= 65 && harness.notifications.length < 2; index += 1) {
      snoozeTriggerNow = triggerNow + index * 5000;
      harness.setNow(snoozeTriggerNow);
      harness.service.sample(snoozeTriggerNow);
    }
    expect(harness.notifications).toHaveLength(2);
    expect(harness.repository.getUsageDay('2026-12-23')?.reminderCount).toBe(2);

    const dismissNow = snoozeTriggerNow + 1000;
    harness.setNow(dismissNow);
    const dismissed = harness.service.handleDismiss(dismissNow);
    expect(dismissed.petState).not.toBe('reminding');
    expect(dismissed.continuousActiveSeconds).toBe(0);
    expect(harness.repository.getReminderLog('2026-12-23').map((item) => item.action)).toEqual([
      'shown',
      'snoozed',
      'shown',
      'dismissed',
    ]);
  });

  it('保存与恢复默认设置会广播设置并立即落盘', async () => {
    const start = new Date(2026, 11, 23, 10, 0, 0).getTime();
    const harness = await createHarness(start);
    harness.service.sample(start);

    const custom: Settings = {
      ...DEFAULT_SETTINGS,
      reminderMinutes: 30,
      paused: true,
    };
    harness.setNow(start + 5000);
    const saved = harness.service.saveSettings(custom, start + 5000);
    expect(saved).toEqual(custom);
    expect(harness.repository.getSettings()).toEqual(custom);
    expect(harness.settingsEvents).toEqual([custom]);
    expect(harness.service.getSnapshot(start + 5000).paused).toBe(true);

    harness.setNow(start + 10_000);
    const pausedSample = harness.service.sample(start + 10_000);
    expect(pausedSample.todayActiveSeconds).toBe(0);

    harness.setNow(start + 11_000);
    const reset = harness.service.resetSettings(start + 11_000);
    expect(reset).toEqual(DEFAULT_SETTINGS);
    expect(harness.repository.getSettings()).toEqual(DEFAULT_SETTINGS);
    expect(harness.settingsEvents).toHaveLength(2);
    expect(harness.service.getSnapshot(start + 11_000).paused).toBe(false);
  });

  it('历史列表返回最近 7 天并补零', async () => {
    const now = new Date(2026, 11, 23, 12, 0, 0).getTime();
    const iso = new Date(now).toISOString();
    const harness = await createHarness(now);
    harness.repository.addActiveSeconds('2026-12-22', 120, iso);
    harness.repository.addActiveSeconds('2026-12-23', 300, iso);
    harness.repository.recordReminder('2026-12-23', 'shown', iso);

    const history = harness.service.getHistory(now);
    expect(history).toHaveLength(7);
    expect(history[0]).toEqual({
      dateKey: '2026-12-23',
      activeSeconds: 300,
      reminderCount: 1,
      isToday: true,
    });
    expect(history[1]).toEqual({
      dateKey: '2026-12-22',
      activeSeconds: 120,
      reminderCount: 0,
      isToday: false,
    });
    expect(history[6]?.dateKey).toBe('2026-12-17');
    expect(history[6]?.activeSeconds).toBe(0);
  });
});
