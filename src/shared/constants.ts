import type { PetAppearance, Settings } from './types';

export const APP_NAME = '喵时';
export const APP_ID = 'com.chabeilong.miaotime';
export const REMINDER_TITLE = '喵时提醒';

export const TICK_MS = 5000;
export const SAVE_INTERVAL_MS = 60000;
export const MAX_DELTA_MS = TICK_MS * 3;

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
export const DOUBLE_CLICK_WINDOW_MS = 500;
export const SINGLE_CLICK_DELAY_MS = 520;
export const REMINDER_BUBBLE_TIMEOUT_MS = 60000;

export const PET_APPEARANCE_IDS = ['orange', 'white', 'black'] as const;

export interface PetAppearanceOption {
  id: PetAppearance;
  name: string;
  description: string;
}

export const PET_APPEARANCE_OPTIONS: readonly PetAppearanceOption[] = [
  { id: 'orange', name: '力猫', description: '你锻炼了吗！' },
  { id: 'white', name: '萌猫', description: '记得休息，按时吃饭~' },
  { id: 'black', name: '呆猫', description: '？' },
];

export const DEFAULT_SETTINGS: Settings = {
  reminderMinutes: DEFAULT_REMINDER_MINUTES,
  snoozeMinutes: DEFAULT_SNOOZE_MINUTES,
  idleResetSeconds: DEFAULT_IDLE_RESET_SECONDS,
  launchAtLogin: true,
  alwaysOnTop: true,
  petScale: 1,
  petAppearance: 'orange',
  soundEnabled: true,
  paused: false,
};
