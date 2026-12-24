import { describe, expect, it } from 'vitest';

import { DEFAULT_SETTINGS } from '../src/shared/constants';
import {
  booleanSchema,
  dragStartPayloadSchema,
  parseSettings,
  parseSettingsSafe,
  reminderActionSchema,
  settingsSchema,
  windowPositionSchema,
} from '../src/shared/schemas';

describe('settingsSchema', () => {
  it('默认设置可通过校验', () => {
    expect(settingsSchema.parse(DEFAULT_SETTINGS)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings({ ...DEFAULT_SETTINGS, reminderMinutes: 10 })).toEqual({
      ...DEFAULT_SETTINGS,
      reminderMinutes: 10,
    });
    expect(parseSettingsSafe(DEFAULT_SETTINGS).success).toBe(true);
  });

  it('拒绝越界或非整数值', () => {
    const invalidCases = [
      { ...DEFAULT_SETTINGS, reminderMinutes: 9 },
      { ...DEFAULT_SETTINGS, reminderMinutes: 181 },
      { ...DEFAULT_SETTINGS, reminderMinutes: 45.5 },
      { ...DEFAULT_SETTINGS, snoozeMinutes: 0 },
      { ...DEFAULT_SETTINGS, snoozeMinutes: 61 },
      { ...DEFAULT_SETTINGS, idleResetSeconds: 59 },
      { ...DEFAULT_SETTINGS, idleResetSeconds: 3601 },
      { ...DEFAULT_SETTINGS, petScale: 0.4 },
      { ...DEFAULT_SETTINGS, petScale: 2.1 },
      { ...DEFAULT_SETTINGS, petAppearance: 'pink' },
      { ...DEFAULT_SETTINGS, alwaysOnTop: 'true' },
    ];

    for (const invalid of invalidCases) {
      expect(() => parseSettings(invalid)).toThrow();
      expect(parseSettingsSafe(invalid).success).toBe(false);
    }
  });

  it('拒绝多余字段与缺失字段', () => {
    expect(() => parseSettings({ ...DEFAULT_SETTINGS, extra: true })).toThrow();
    const { snoozeMinutes: _removed, ...missingField } = DEFAULT_SETTINGS;
    expect(() => parseSettings(missingField)).toThrow();
  });

  it('允许设置范围边界值', () => {
    const boundaries = {
      ...DEFAULT_SETTINGS,
      reminderMinutes: 180,
      snoozeMinutes: 60,
      idleResetSeconds: 3600,
      petScale: 2,
      petAppearance: 'white',
      paused: true,
    } as const;
    expect(parseSettings(boundaries)).toEqual(boundaries);
  });
});

describe('拖拽与窗口校验', () => {
  it('拖拽载荷允许负数与小数', () => {
    expect(dragStartPayloadSchema.parse({ offsetX: -12.5, offsetY: 300.25 })).toEqual({
      offsetX: -12.5,
      offsetY: 300.25,
    });
    expect(() => dragStartPayloadSchema.parse({ offsetX: Number.NaN, offsetY: 0 })).toThrow();
    expect(() =>
      dragStartPayloadSchema.parse({ offsetX: Number.POSITIVE_INFINITY, offsetY: 0 }),
    ).toThrow();
    expect(() => dragStartPayloadSchema.parse({ offsetX: 1, offsetY: 2, extra: 3 })).toThrow();
  });

  it('窗口坐标接受任意整数（含负坐标与超大坐标）', () => {
    expect(windowPositionSchema.parse({ x: -1920, y: -300 })).toEqual({ x: -1920, y: -300 });
    expect(windowPositionSchema.parse({ x: 20000, y: 8000 })).toEqual({ x: 20000, y: 8000 });
    expect(() => windowPositionSchema.parse({ x: 1.5, y: 0 })).toThrow();
    expect(() => windowPositionSchema.parse({ x: '1', y: 0 })).toThrow();
  });

  it('布尔入参只接受 true/false', () => {
    expect(booleanSchema.parse(true)).toBe(true);
    expect(booleanSchema.parse(false)).toBe(false);
    for (const invalid of [0, 1, 'true', null, undefined]) {
      expect(() => booleanSchema.parse(invalid)).toThrow();
    }
  });

  it('提醒动作枚举', () => {
    expect(reminderActionSchema.parse('shown')).toBe('shown');
    expect(reminderActionSchema.parse('snoozed')).toBe('snoozed');
    expect(reminderActionSchema.parse('dismissed')).toBe('dismissed');
    expect(() => reminderActionSchema.parse('other')).toThrow();
  });
});
