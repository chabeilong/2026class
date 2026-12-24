import { describe, expect, it } from 'vitest';

import {
  addDays,
  buildHistoryDays,
  formatDateKey,
  getDateKey,
  getHistoryDateKeys,
  getWeekDateKeys,
  getWeekDayLabel,
  getWeekRange,
  getWeekSummary,
  parseDateKey,
} from '../src/shared/stats';
import type { UsageDay } from '../src/shared/types';

describe('stats 日期与周范围', () => {
  it('按本地时区生成 YYYY-MM-DD', () => {
    expect(formatDateKey(new Date(2026, 11, 23, 8, 30))).toBe('2026-12-23');
    expect(formatDateKey(new Date(2027, 0, 1, 0, 5))).toBe('2027-01-01');
    expect(getDateKey(new Date(2026, 5, 7).getTime())).toBe('2026-06-07');
  });

  it('解析日期键为本地中午并拒绝非法格式', () => {
    const parsed = parseDateKey('2026-12-23');
    expect(parsed.getFullYear()).toBe(2026);
    expect(parsed.getMonth()).toBe(11);
    expect(parsed.getDate()).toBe(23);
    expect(parsed.getHours()).toBe(12);
    expect(() => parseDateKey('2026/12/23')).toThrow('无效的日期键');
    expect(() => parseDateKey('invalid')).toThrow('无效的日期键');
  });

  it('跨月跨年加减日期', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
    expect(addDays('2026-12-23', 0)).toBe('2026-12-23');
  });

  it('本周固定为周一到周日', () => {
    expect(getWeekDateKeys(new Date(2026, 11, 23, 10, 0))).toEqual([
      '2026-12-21',
      '2026-12-22',
      '2026-12-23',
      '2026-12-24',
      '2026-12-25',
      '2026-12-26',
      '2026-12-27',
    ]);
    expect(getWeekDateKeys(new Date(2026, 11, 21, 0, 5))[0]).toBe('2026-12-21');
    expect(getWeekDateKeys(new Date(2026, 11, 27, 23, 55))[0]).toBe('2026-12-21');
    expect(getWeekDateKeys(new Date(2027, 0, 1, 12, 0))).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);
  });

  it('返回周范围内的起止键', () => {
    const range = getWeekRange(new Date(2026, 11, 23));
    expect(range.startKey).toBe('2026-12-21');
    expect(range.endKey).toBe('2026-12-27');
    expect(range.keys).toHaveLength(7);
  });

  it('周标签与越界索引', () => {
    expect(getWeekDayLabel(0)).toBe('周一');
    expect(getWeekDayLabel(6)).toBe('周日');
    expect(getWeekDayLabel(7)).toBe('');
    expect(getWeekDayLabel(-1)).toBe('');
  });
});

describe('stats 周汇总与历史', () => {
  it('汇总本周活跃时长并把未来日期与非法值归零', () => {
    const now = new Date(2026, 11, 23, 12, 0);
    const result = getWeekSummary(
      {
        '2026-12-21': 120,
        '2026-12-23': 3661,
        '2026-12-27': 999,
        '2026-12-22': -50,
        '2026-12-24': Number.NaN,
      },
      now,
    );

    expect(result.weekDays).toHaveLength(7);
    expect(result.weekDays.map((day) => day.label)).toEqual([
      '周一',
      '周二',
      '周三',
      '周四',
      '周五',
      '周六',
      '周日',
    ]);
    expect(result.weekDays.map((day) => day.activeSeconds)).toEqual([120, 0, 3661, 0, 0, 0, 0]);
    expect(result.weekDays.map((day) => day.isToday)).toEqual([
      false,
      false,
      true,
      false,
      false,
      false,
      false,
    ]);
    expect(result.weekActiveSeconds).toBe(3781);
  });

  it('空数据返回全零周汇总', () => {
    const result = getWeekSummary({}, new Date(2026, 11, 23));
    expect(result.weekActiveSeconds).toBe(0);
    expect(result.weekDays.every((day) => day.activeSeconds === 0)).toBe(true);
  });

  it('生成最近 N 天日期键（倒序）', () => {
    expect(getHistoryDateKeys(new Date(2027, 0, 1), 3)).toEqual([
      '2027-01-01',
      '2026-12-31',
      '2026-12-30',
    ]);
    expect(getHistoryDateKeys(new Date(2027, 0, 1), 0)).toEqual(['2027-01-01']);
  });

  it('构建历史列表时补零并标记今天', () => {
    const now = new Date(2026, 11, 23, 12, 0);
    const days: UsageDay[] = [
      {
        dateKey: '2026-12-23',
        activeSeconds: 300,
        reminderCount: 2,
        updatedAt: '2026-12-23T04:00:00.000Z',
      },
      {
        dateKey: '2026-12-21',
        activeSeconds: 600,
        reminderCount: 0,
        updatedAt: '2026-12-21T04:00:00.000Z',
      },
    ];

    const history = buildHistoryDays(days, now, 4);
    expect(history).toEqual([
      {
        dateKey: '2026-12-23',
        activeSeconds: 300,
        reminderCount: 2,
        isToday: true,
      },
      {
        dateKey: '2026-12-22',
        activeSeconds: 0,
        reminderCount: 0,
        isToday: false,
      },
      {
        dateKey: '2026-12-21',
        activeSeconds: 600,
        reminderCount: 0,
        isToday: false,
      },
      {
        dateKey: '2026-12-20',
        activeSeconds: 0,
        reminderCount: 0,
        isToday: false,
      },
    ]);
  });
});
