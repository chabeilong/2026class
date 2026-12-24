import { describe, expect, it } from 'vitest';

import { DEFAULT_SETTINGS } from '../src/shared/constants';
import {
  createReminderState,
  derivePetState,
  dismissReminder,
  type ReminderTickInput,
  snoozeReminder,
  tickReminder,
} from '../src/shared/reminder-core';
import type { ReminderControllerState } from '../src/shared/types';

function inputAt(
  now: number,
  activeDeltaSeconds: number,
  overrides: Partial<ReminderTickInput> = {},
): ReminderTickInput {
  return {
    now,
    activeDeltaSeconds,
    idleSeconds: 0,
    resetContinuous: false,
    isActive: true,
    settings: DEFAULT_SETTINGS,
    ...overrides,
  };
}

describe('reminder-core 提醒触发', () => {
  it('连续活跃达到提醒间隔时触发并重置连续计时', () => {
    const initial = createReminderState();
    const almost = tickReminder(initial, inputAt(10_000, 2695));
    expect(almost.shouldTrigger).toBe(false);
    expect(almost.state.continuousActiveSeconds).toBe(2695);
    expect(almost.nextReminderInSeconds).toBe(5);

    const triggered = tickReminder(almost.state, inputAt(20_000, 5));
    expect(triggered.shouldTrigger).toBe(true);
    expect(triggered.state.continuousActiveSeconds).toBe(0);
    expect(triggered.state.snoozeUntilMs).toBeNull();
    expect(triggered.nextReminderInSeconds).toBe(2700);
  });

  it('未达到阈值不触发', () => {
    const result = tickReminder(createReminderState(), inputAt(10_000, 120));
    expect(result.shouldTrigger).toBe(false);
    expect(result.state.continuousActiveSeconds).toBe(120);
    expect(result.nextReminderInSeconds).toBe(2580);
  });
});

describe('reminder-core 重置条件', () => {
  it('暂停统计时冻结连续计时与 snooze 且不触发', () => {
    const state: ReminderControllerState = {
      continuousActiveSeconds: 2000,
      snoozeUntilMs: 999_999,
    };
    const result = tickReminder(
      state,
      inputAt(10_000, 999, { settings: { ...DEFAULT_SETTINGS, paused: true } }),
    );
    expect(result.shouldTrigger).toBe(false);
    expect(result.state).toEqual({ continuousActiveSeconds: 2000, snoozeUntilMs: 999_999 });
    expect(result.nextReminderInSeconds).toBe(0);
  });

  it('resetContinuous 时清零并清空 snooze', () => {
    const state: ReminderControllerState = {
      continuousActiveSeconds: 500,
      snoozeUntilMs: 100_000,
    };
    const result = tickReminder(state, inputAt(10_000, 10, { resetContinuous: true }));
    expect(result.state).toEqual({ continuousActiveSeconds: 0, snoozeUntilMs: null });
    expect(result.shouldTrigger).toBe(false);
  });

  it('空闲达到重置阈值时清零并清空 snooze', () => {
    const state: ReminderControllerState = {
      continuousActiveSeconds: 500,
      snoozeUntilMs: 100_000,
    };
    const result = tickReminder(state, inputAt(10_000, 0, { idleSeconds: 300, isActive: false }));
    expect(result.state).toEqual({ continuousActiveSeconds: 0, snoozeUntilMs: null });
    expect(result.shouldTrigger).toBe(false);
  });
});

describe('reminder-core 稍后提醒与知道啦', () => {
  it('snooze 到点且仍活跃时再次触发', () => {
    const now = 100_000;
    const triggered = tickReminder(createReminderState(), inputAt(now, 2700));
    expect(triggered.shouldTrigger).toBe(true);

    const snoozed = snoozeReminder(triggered.state, 5, now);
    expect(snoozed.snoozeUntilMs).toBe(now + 300_000);

    const waiting = tickReminder(snoozed, inputAt(now + 10_000, 10));
    expect(waiting.shouldTrigger).toBe(false);
    expect(waiting.nextReminderInSeconds).toBe(290);

    const due = tickReminder(waiting.state, inputAt(now + 300_000, 5));
    expect(due.shouldTrigger).toBe(true);
    expect(due.state).toEqual({ continuousActiveSeconds: 0, snoozeUntilMs: null });
  });

  it('snooze 到点但用户已不活跃时不触发', () => {
    const snoozed: ReminderControllerState = {
      continuousActiveSeconds: 0,
      snoozeUntilMs: 300_000,
    };
    const result = tickReminder(
      snoozed,
      inputAt(400_000, 0, { idleSeconds: 120, isActive: false }),
    );
    expect(result.shouldTrigger).toBe(false);
    expect(result.nextReminderInSeconds).toBe(0);
    expect(result.state.snoozeUntilMs).toBe(300_000);
  });

  it('知道啦会清零连续计时与 snooze', () => {
    const dismissed = dismissReminder({
      continuousActiveSeconds: 200,
      snoozeUntilMs: 500_000,
    });
    expect(dismissed).toEqual({ continuousActiveSeconds: 0, snoozeUntilMs: null });
  });

  it('snooze 负数分钟按 0 处理', () => {
    const snoozed = snoozeReminder({ continuousActiveSeconds: 10, snoozeUntilMs: null }, -5, 1000);
    expect(snoozed.snoozeUntilMs).toBe(1000);
  });
});

describe('derivePetState', () => {
  it('提醒中优先返回 reminding', () => {
    expect(derivePetState(0, 45, true)).toBe('reminding');
  });

  it('接近提醒阈值时返回 sleepy', () => {
    expect(derivePetState(2024, 45, false)).toBe('idle');
    expect(derivePetState(2025, 45, false)).toBe('sleepy');
    expect(derivePetState(2700, 45, false)).toBe('sleepy');
  });

  it('阈值为 0 时返回 idle', () => {
    expect(derivePetState(100, 0, false)).toBe('idle');
  });
});
