export type PetState = 'idle' | 'happy' | 'sleepy' | 'reminding';

export type PetAppearance = 'orange' | 'white' | 'black';

export type ReminderAction = 'shown' | 'snoozed' | 'dismissed';

export interface UsageDay {
  dateKey: string;
  activeSeconds: number;
  reminderCount: number;
  updatedAt: string;
}

export interface Settings {
  reminderMinutes: number;
  snoozeMinutes: number;
  idleResetSeconds: number;
  launchAtLogin: boolean;
  alwaysOnTop: boolean;
  petScale: number;
  petAppearance: PetAppearance;
  soundEnabled: boolean;
  paused: boolean;
}

export interface WeekDay {
  date: string;
  label: string;
  activeSeconds: number;
  isToday: boolean;
}

export interface TrackerSnapshot {
  todayActiveSeconds: number;
  weekActiveSeconds: number;
  weekDays: WeekDay[];
  continuousActiveSeconds: number;
  todayReminderCount: number;
  paused: boolean;
  nextReminderInSeconds: number;
  petState: PetState;
}

export interface HistoryDay {
  dateKey: string;
  activeSeconds: number;
  reminderCount: number;
  isToday: boolean;
}

export interface WindowPosition {
  x: number;
  y: number;
}

export interface WindowSize {
  width: number;
  height: number;
}

export interface Rectangle {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DragStartPayload {
  offsetX: number;
  offsetY: number;
}

export interface RuntimeState {
  continuousActiveSeconds: number;
  updatedAt: string;
}

export interface ReminderControllerState {
  continuousActiveSeconds: number;
  snoozeUntilMs: number | null;
}

export interface ReminderActionResult {
  action: ReminderAction;
  at: number;
}
