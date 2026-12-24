import type { AppPingResult, MiaoBridge } from '../../src/shared/bridge-types';
import { DEFAULT_SETTINGS } from '../../src/shared/constants';
import type {
  DragStartPayload,
  HistoryDay,
  Settings,
  TrackerSnapshot,
} from '../../src/shared/types';

export interface MockBridgeCalls {
  saveSettings: Settings[];
  resetSettings: number;
  dragStart: DragStartPayload[];
  dragEnd: number;
  ignoreMouseEvents: boolean[];
  showPetContextMenu: number;
  openDashboard: number;
  openSettings: number;
  goBack: number;
  snoozeReminder: number;
  dismissReminder: number;
}

export interface MockBridgeController {
  bridge: MiaoBridge;
  calls: MockBridgeCalls;
  setSnapshot: (snapshot: TrackerSnapshot) => void;
  setHistory: (history: HistoryDay[]) => void;
  setSettings: (settings: Settings) => void;
  emitSnapshot: (snapshot: TrackerSnapshot) => void;
  emitSettings: (settings: Settings) => void;
  resetCalls: () => void;
}

export function createDefaultSnapshot(): TrackerSnapshot {
  return {
    todayActiveSeconds: 3660,
    weekActiveSeconds: 7200,
    weekDays: [
      { date: '2026-12-21', label: '周一', activeSeconds: 1200, isToday: false },
      { date: '2026-12-22', label: '周二', activeSeconds: 1800, isToday: false },
      { date: '2026-12-23', label: '周三', activeSeconds: 3660, isToday: false },
      { date: '2026-12-24', label: '周四', activeSeconds: 0, isToday: false },
      { date: '2026-12-25', label: '周五', activeSeconds: 0, isToday: true },
      { date: '2026-12-26', label: '周六', activeSeconds: 0, isToday: false },
      { date: '2026-12-27', label: '周日', activeSeconds: 0, isToday: false },
    ],
    continuousActiveSeconds: 1800,
    todayReminderCount: 2,
    paused: false,
    nextReminderInSeconds: 600,
    petState: 'idle',
  };
}

export function createDefaultHistory(): HistoryDay[] {
  return [
    { dateKey: '2026-12-23', activeSeconds: 3660, reminderCount: 2, isToday: true },
    { dateKey: '2026-12-22', activeSeconds: 1500, reminderCount: 1, isToday: false },
    { dateKey: '2026-12-21', activeSeconds: 1200, reminderCount: 0, isToday: false },
  ];
}

export function createEmptyHistory(): HistoryDay[] {
  return [
    { dateKey: '2026-12-23', activeSeconds: 0, reminderCount: 0, isToday: true },
    { dateKey: '2026-12-22', activeSeconds: 0, reminderCount: 0, isToday: false },
  ];
}

export function createMockBridge(): MockBridgeController {
  let currentSnapshot = createDefaultSnapshot();
  let currentHistory = createDefaultHistory();
  let currentSettings: Settings = { ...DEFAULT_SETTINGS };
  const snapshotListeners = new Set<(snapshot: TrackerSnapshot) => void>();
  const settingsListeners = new Set<(settings: Settings) => void>();

  const calls: MockBridgeCalls = {
    saveSettings: [],
    resetSettings: 0,
    dragStart: [],
    dragEnd: 0,
    ignoreMouseEvents: [],
    showPetContextMenu: 0,
    openDashboard: 0,
    openSettings: 0,
    goBack: 0,
    snoozeReminder: 0,
    dismissReminder: 0,
  };

  const emitSnapshot = (snapshot: TrackerSnapshot): void => {
    currentSnapshot = snapshot;
    for (const listener of snapshotListeners) {
      listener(snapshot);
    }
  };

  const emitSettings = (settings: Settings): void => {
    currentSettings = settings;
    for (const listener of settingsListeners) {
      listener(settings);
    }
  };

  const bridge: MiaoBridge = {
    ping: (): Promise<AppPingResult> => Promise.resolve({ status: 'ok', appVersion: 'test' }),
    getSnapshot: () => Promise.resolve(currentSnapshot),
    getHistory: () => Promise.resolve(currentHistory),
    getSettings: () => Promise.resolve(currentSettings),
    saveSettings: (settings) => {
      calls.saveSettings.push(settings);
      emitSettings(settings);
      return Promise.resolve(settings);
    },
    resetSettings: () => {
      calls.resetSettings += 1;
      const defaults = { ...DEFAULT_SETTINGS };
      emitSettings(defaults);
      return Promise.resolve(defaults);
    },
    dragStart: (payload) => {
      calls.dragStart.push(payload);
      return Promise.resolve();
    },
    dragEnd: () => {
      calls.dragEnd += 1;
      return Promise.resolve();
    },
    setIgnoreMouseEvents: (ignore) => {
      calls.ignoreMouseEvents.push(ignore);
      return Promise.resolve();
    },
    showPetContextMenu: () => {
      calls.showPetContextMenu += 1;
      return Promise.resolve();
    },
    openDashboard: () => {
      calls.openDashboard += 1;
      return Promise.resolve();
    },
    openSettings: () => {
      calls.openSettings += 1;
      return Promise.resolve();
    },
    goBack: () => {
      calls.goBack += 1;
      return Promise.resolve();
    },
    snoozeReminder: () => {
      calls.snoozeReminder += 1;
      const next = { ...currentSnapshot, petState: 'idle' as const, nextReminderInSeconds: 300 };
      emitSnapshot(next);
      return Promise.resolve(next);
    },
    dismissReminder: () => {
      calls.dismissReminder += 1;
      const next = {
        ...currentSnapshot,
        petState: 'idle' as const,
        continuousActiveSeconds: 0,
      };
      emitSnapshot(next);
      return Promise.resolve(next);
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

  return {
    bridge,
    calls,
    setSnapshot: (snapshot) => {
      currentSnapshot = snapshot;
    },
    setHistory: (history) => {
      currentHistory = history;
    },
    setSettings: (settings) => {
      currentSettings = settings;
    },
    emitSnapshot,
    emitSettings,
    resetCalls: () => {
      calls.saveSettings.length = 0;
      calls.resetSettings = 0;
      calls.dragStart.length = 0;
      calls.dragEnd = 0;
      calls.ignoreMouseEvents.length = 0;
      calls.showPetContextMenu = 0;
      calls.openDashboard = 0;
      calls.openSettings = 0;
      calls.goBack = 0;
      calls.snoozeReminder = 0;
      calls.dismissReminder = 0;
    },
  };
}
