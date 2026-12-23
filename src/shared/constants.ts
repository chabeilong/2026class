import type { Settings } from './types';

export const APP_NAME = '喵时';
export const APP_ID = 'com.chabeilong.miaotime';
export const REMINDER_TITLE = '喵时提醒';

export const TICK_MS = 5000;
export const SAVE_INTERVAL_MS = 60000;
export const MAX_DELTA_MS = TICK_MS * 3;

export const DEFAULT_IDLE_THRESHOLD_SECONDS = 60;
export const DEFAULT_IDLE_RESET_SECONDS = 300;
export const DEFAULT_REMINDER_MINUTES = 45;
export const DEFAULT_SNOOZE_MINUTES = 5;

export const REMINDER_MINUTES_MIN = 10;
export const REMINDER_MINUTES_MAX = 180;
export const SNOOZE_MINUTES_MIN = 1;
export const SNOOZE_MINUTES_MAX = 60;
export const IDLE_RESET_SECONDS_MIN = 60;
export const IDLE_RESET_SECONDS_MAX = 3600;
export const PET_SCALE_MIN = 0.5;
export const PET_SCALE_MAX = 2;

export const DIALOGUE_COOLDOWN_MS = 2000;
export const REMINDER_BUBBLE_TIMEOUT_MS = 60000;

export const DEFAULT_SETTINGS: Settings = {
  reminderMinutes: DEFAULT_REMINDER_MINUTES,
  snoozeMinutes: DEFAULT_SNOOZE_MINUTES,
  idleResetSeconds: DEFAULT_IDLE_RESET_SECONDS,
  launchAtLogin: false,
  alwaysOnTop: true,
  petScale: 1,
  soundEnabled: true,
  paused: false,
};
