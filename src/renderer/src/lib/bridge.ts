import type { AppPingResult, MiaoBridge } from '@shared/bridge-types';
import { DEFAULT_SETTINGS } from '@shared/constants';
import { addDays, buildHistoryDays, getDateKey, getWeekSummary } from '@shared/stats';
import type { HistoryDay, Settings, TrackerSnapshot, UsageDay } from '@shared/types';

declare global {
  interface Window {
    miao?: MiaoBridge;
  }
}

function createPreviewSnapshot(now: number, settings: Settings): TrackerSnapshot {
  const todayKey = getDateKey(now);
  const usage: Record<string, number> = {
    [todayKey]: 5120,
    [addDays(todayKey, -1)]: 7320,
    [addDays(todayKey, -2)]: 4100,
    [addDays(todayKey, -3)]: 6500,
  };
  const { weekDays, weekActiveSeconds } = getWeekSummary(usage, now);
  return {
    todayActiveSeconds: 5120,
    weekActiveSeconds,
    weekDays,
    continuousActiveSeconds: 1620,
    todayReminderCount: 1,
    paused: settings.paused,
    nextReminderInSeconds: settings.paused ? 0 : Math.max(0, settings.reminderMinutes * 60 - 1620),
    petState: 'idle',
  };
}

function createPreviewHistory(now: number): HistoryDay[] {
  const todayKey = getDateKey(now);
  const iso = new Date(now).toISOString();
  const days: UsageDay[] = [
    {
      dateKey: todayKey,
      activeSeconds: 5120,
      reminderCount: 1,
      updatedAt: iso,
    },
    {
      dateKey: addDays(todayKey, -1),
      activeSeconds: 7320,
      reminderCount: 3,
      updatedAt: iso,
    },
    {
      dateKey: addDays(todayKey, -2),
      activeSeconds: 4100,
      reminderCount: 1,
      updatedAt: iso,
    },
    {
      dateKey: addDays(todayKey, -3),
      activeSeconds: 6500,
      reminderCount: 2,
      updatedAt: iso,
    },
  ];
  return buildHistoryDays(days, now, 7);
}

function createPreviewBridge(): MiaoBridge {
  let settings: Settings = { ...DEFAULT_SETTINGS };
  let snapshot: TrackerSnapshot = createPreviewSnapshot(Date.now(), settings);
  const snapshotListeners = new Set<(value: TrackerSnapshot) => void>();
  const settingsListeners = new Set<(value: Settings) => void>();

  const emitSnapshot = (next: TrackerSnapshot): void => {
    snapshot = next;
    for (const listener of snapshotListeners) {
      listener(next);
    }
  };

  const emitSettings = (next: Settings): void => {
    settings = next;
    for (const listener of settingsListeners) {
      listener(next);
    }
    emitSnapshot({ ...snapshot, paused: settings.paused });
  };

  return {
    ping: (): Promise<AppPingResult> => Promise.resolve({ status: 'preview', appVersion: '0.1.0' }),
    getSnapshot: () => Promise.resolve(snapshot),
    getHistory: () => Promise.resolve(createPreviewHistory(Date.now())),
    getSettings: () => Promise.resolve(settings),
    saveSettings: (next) => {
      emitSettings(next);
      return Promise.resolve(settings);
    },
    resetSettings: () => {
      emitSettings({ ...DEFAULT_SETTINGS });
      return Promise.resolve(settings);
    },
    dragStart: () => Promise.resolve(),
    dragEnd: () => Promise.resolve(),
    setIgnoreMouseEvents: () => Promise.resolve(),
    showPetContextMenu: () => Promise.resolve(),
    openDashboard: () => {
      window.location.hash = '#/dashboard';
      return Promise.resolve();
    },
    openSettings: () => {
      window.location.hash = '#/settings';
      return Promise.resolve();
    },
    snoozeReminder: () => {
      emitSnapshot({ ...snapshot, petState: 'idle', nextReminderInSeconds: 300 });
      return Promise.resolve(snapshot);
    },
    dismissReminder: () => {
      emitSnapshot({
        ...snapshot,
        petState: 'idle',
        continuousActiveSeconds: 0,
        nextReminderInSeconds: settings.reminderMinutes * 60,
      });
      return Promise.resolve(snapshot);
    },
    onSnapshot: (listener) => {
      snapshotListeners.add(listener);
      return () => {
        snapshotListeners.delete(listener);
      };
    },
    onSettingsUpdated: (listener) => {
      settingsListeners.add(listener);
      return () => {
        settingsListeners.delete(listener);
      };
    },
  };
}

export const bridge: MiaoBridge = window.miao ?? createPreviewBridge();
