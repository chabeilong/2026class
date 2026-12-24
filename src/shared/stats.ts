import type { HistoryDay, UsageDay, WeekDay } from './types';

const WEEK_DAY_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'] as const;
const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export interface WeekRange {
  startKey: string;
  endKey: string;
  keys: string[];
}

export function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDateKey(now: Date | number): string {
  return formatDateKey(now instanceof Date ? now : new Date(now));
}

export function parseDateKey(dateKey: string): Date {
  if (!DATE_KEY_PATTERN.test(dateKey)) {
    throw new Error(`无效的日期键：${dateKey}`);
  }
  const [yearText, monthText, dayText] = dateKey.split('-');
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    throw new Error(`无效的日期键：${dateKey}`);
  }
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

export function addDays(dateKey: string, days: number): string {
  const base = parseDateKey(dateKey);
  const moved = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days, 12, 0, 0, 0);
  return formatDateKey(moved);
}

export function getWeekDayLabel(index: number): string {
  return WEEK_DAY_LABELS[index] ?? '';
}

export function getWeekDateKeys(now: Date | number): string[] {
  const date = now instanceof Date ? now : new Date(now);
  const dayOfWeek = date.getDay();
  const offsetFromMonday = (dayOfWeek + 6) % 7;
  const monday = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() - offsetFromMonday,
    12,
    0,
    0,
    0,
  );
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() + index,
      12,
      0,
      0,
      0,
    );
    return formatDateKey(day);
  });
}

export function getWeekRange(now: Date | number): WeekRange {
  const keys = getWeekDateKeys(now);
  const todayKey = getDateKey(now);
  return {
    startKey: keys[0] ?? todayKey,
    endKey: keys[6] ?? todayKey,
    keys,
  };
}

export function getWeekSummary(
  usageByDate: Readonly<Record<string, number | undefined>>,
  now: Date | number,
): { weekDays: WeekDay[]; weekActiveSeconds: number } {
  const todayKey = getDateKey(now);
  const keys = getWeekDateKeys(now);
  const weekDays: WeekDay[] = keys.map((date, index) => {
    const rawValue = usageByDate[date];
    const isFuture = date > todayKey;
    const activeSeconds =
      !isFuture && typeof rawValue === 'number' && Number.isFinite(rawValue) && rawValue > 0
        ? Math.floor(rawValue)
        : 0;
    return {
      date,
      label: getWeekDayLabel(index),
      activeSeconds,
      isToday: date === todayKey,
    };
  });
  const weekActiveSeconds = weekDays.reduce((total, day) => total + day.activeSeconds, 0);
  return { weekDays, weekActiveSeconds };
}

export function getHistoryDateKeys(now: Date | number, count = 7): string[] {
  const safeCount = Math.max(1, Math.floor(count));
  const todayKey = getDateKey(now);
  return Array.from({ length: safeCount }, (_, index) => addDays(todayKey, -index));
}

export function buildHistoryDays(
  days: readonly UsageDay[],
  now: Date | number,
  count = 7,
): HistoryDay[] {
  const todayKey = getDateKey(now);
  const byDate = new Map(days.map((day) => [day.dateKey, day]));
  return getHistoryDateKeys(now, count).map((dateKey) => {
    const matched = byDate.get(dateKey);
    return {
      dateKey,
      activeSeconds: matched?.activeSeconds ?? 0,
      reminderCount: matched?.reminderCount ?? 0,
      isToday: dateKey === todayKey,
    };
  });
}
