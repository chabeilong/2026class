import type { DragStartPayload, HistoryDay, Settings, TrackerSnapshot } from './types';

export interface AppPingResult {
  status: string;
  appVersion: string;
}

export interface MiaoBridge {
  ping: () => Promise<AppPingResult>;
  getSnapshot: () => Promise<TrackerSnapshot>;
  getHistory: () => Promise<HistoryDay[]>;
  getSettings: () => Promise<Settings>;
  saveSettings: (settings: Settings) => Promise<Settings>;
  resetSettings: () => Promise<Settings>;
  dragStart: (payload: DragStartPayload) => Promise<void>;
  dragEnd: () => Promise<void>;
  setIgnoreMouseEvents: (ignore: boolean) => Promise<void>;
  showPetContextMenu: () => Promise<void>;
  openDashboard: () => Promise<void>;
  openSettings: () => Promise<void>;
  goBack: () => Promise<void>;
  snoozeReminder: () => Promise<TrackerSnapshot>;
  dismissReminder: () => Promise<TrackerSnapshot>;
  onSnapshot: (listener: (snapshot: TrackerSnapshot) => void) => () => void;
  onSettingsUpdated: (listener: (settings: Settings) => void) => () => void;
}
