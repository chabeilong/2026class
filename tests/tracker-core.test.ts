import { describe, expect, it } from 'vitest';

import { MAX_DELTA_MS, TICK_MS } from '../src/shared/constants';
import {
  applyTrackerEvent,
  createTrackerState,
  tickTracker,
  type TrackerCoreState,
  type TrackerTickInput,
} from '../src/shared/tracker-core';

const BASE = new Date(2026, 11, 23, 10, 0, 0).getTime();

function tick(
  state: TrackerCoreState,
  now: number,
  overrides: Partial<TrackerTickInput> = {},
): ReturnType<typeof tickTracker> {
  return tickTracker(state, {
    now,
    idleSeconds: 0,
    idleResetSeconds: 300,
    paused: false,
    ...overrides,
  });
}

describe('tracker-core 基础采样', () => {
  it('初始化状态与初始活跃时长', () => {
    const state = createTrackerState(BASE, 120);
    expect(state).toEqual({
      dateKey: '2026-12-23',
      activeSecondsToday: 120,
      lastTickAt: null,
      locked: false,
      suspended: false,
    });
    expect(createTrackerState(BASE, -50).activeSecondsToday).toBe(0);
    expect(createTrackerState(BASE, 12.9).activeSecondsToday).toBe(12);
  });

  it('首次 tick 不累计，后续活跃 tick 按 delta 累计', () => {
    const initial = createTrackerState(BASE);
    const first = tick(initial, BASE);
    expect(first.activeDeltaSeconds).toBe(0);
    expect(first.state.lastTickAt).toBe(BASE);
    expect(first.state.activeSecondsToday).toBe(0);

    const second = tick(first.state, BASE + TICK_MS);
    expect(second.activeDeltaSeconds).toBe(5);
    expect(second.state.activeSecondsToday).toBe(5);
    expect(second.isActive).toBe(true);
    expect(second.resetContinuous).toBe(false);
  });
});

describe('tracker-core 空闲与暂停', () => {
  it('空闲但未达重置阈值：屏幕亮着仍计入活跃时长且不清零连续计时', () => {
    const started = tick(createTrackerState(BASE), BASE);
    const idle = tick(started.state, BASE + TICK_MS, { idleSeconds: 60 });
    expect(idle.activeDeltaSeconds).toBe(5);
    expect(idle.isActive).toBe(true);
    expect(idle.idleReset).toBe(false);
    expect(idle.resetContinuous).toBe(false);
    expect(idle.state.activeSecondsToday).toBe(5);
  });

  it('达到空闲重置阈值：仍计入活跃时长，但标记 idleReset 并要求重置连续计时', () => {
    const started = tick(createTrackerState(BASE), BASE);
    const result = tick(started.state, BASE + TICK_MS, { idleSeconds: 300 });
    expect(result.idleReset).toBe(true);
    expect(result.resetContinuous).toBe(true);
    expect(result.activeDeltaSeconds).toBe(5);
    expect(result.state.activeSecondsToday).toBe(5);
  });

  it('空闲 8 分钟达到自定义重置阈值时重置连续计时但仍计入活跃时长', () => {
    const started = tick(createTrackerState(BASE), BASE);
    const stillCounting = tick(started.state, BASE + TICK_MS, {
      idleSeconds: 479,
      idleResetSeconds: 480,
    });
    expect(stillCounting.activeDeltaSeconds).toBe(5);
    expect(stillCounting.resetContinuous).toBe(false);
    const cold = tick(stillCounting.state, BASE + TICK_MS * 2, {
      idleSeconds: 480,
      idleResetSeconds: 480,
    });
    expect(cold.activeDeltaSeconds).toBe(5);
    expect(cold.idleReset).toBe(true);
    expect(cold.resetContinuous).toBe(true);
  });

  it('暂停统计期间不累计但冻结连续计时，等待恢复时决定是否继续', () => {
    const started = tick(createTrackerState(BASE), BASE);
    const active = tick(started.state, BASE + TICK_MS);
    expect(active.state.activeSecondsToday).toBe(5);
    const paused = tick(active.state, BASE + TICK_MS * 2, { paused: true, idleSeconds: 999 });
    expect(paused.activeDeltaSeconds).toBe(0);
    expect(paused.resetContinuous).toBe(false);
    expect(paused.state.activeSecondsToday).toBe(5);
  });
});

describe('tracker-core 锁屏与休眠', () => {
  it('锁屏不计时，解锁后重置采样时间戳避免计入离开时间', () => {
    const started = tick(createTrackerState(BASE), BASE);
    const locked = applyTrackerEvent(started.state, 'lock-screen');
    expect(locked.locked).toBe(true);
    expect(locked.lastTickAt).toBeNull();

    const paused = tick(locked, BASE + TICK_MS);
    expect(paused.activeDeltaSeconds).toBe(0);
    expect(paused.resetContinuous).toBe(true);

    const unlocked = applyTrackerEvent(paused.state, 'unlock-screen');
    expect(unlocked.locked).toBe(false);
    expect(unlocked.lastTickAt).toBeNull();

    const afterUnlock = tick(unlocked, BASE + 10_000);
    expect(afterUnlock.activeDeltaSeconds).toBe(0);
    const nextActive = tick(afterUnlock.state, BASE + 15_000);
    expect(nextActive.activeDeltaSeconds).toBe(5);
  });

  it('休眠暂停同样不计时，恢复后首个 tick 不累计', () => {
    const started = tick(createTrackerState(BASE), BASE);
    const suspended = applyTrackerEvent(started.state, 'suspend');
    expect(suspended.suspended).toBe(true);
    const paused = tick(suspended, BASE + TICK_MS, { idleSeconds: 0 });
    expect(paused.activeDeltaSeconds).toBe(0);
    expect(paused.resetContinuous).toBe(true);

    const resumed = applyTrackerEvent(paused.state, 'resume');
    expect(resumed.lastTickAt).toBeNull();
    const firstAfterResume = tick(resumed, BASE + 20_000);
    expect(firstAfterResume.activeDeltaSeconds).toBe(0);
  });
});

describe('tracker-core delta 钳制与跨天', () => {
  it('单次 delta 超过上限时按 MAX_DELTA_MS 钳制', () => {
    const started = tick(createTrackerState(BASE), BASE);
    const result = tick(started.state, BASE + TICK_MS * 12);
    expect(MAX_DELTA_MS).toBe(15_000);
    expect(result.activeDeltaSeconds).toBe(15);
  });

  it('时钟回拨时 delta 归零', () => {
    const started = tick(createTrackerState(BASE), BASE);
    const result = tick(started.state, BASE - TICK_MS);
    expect(result.activeDeltaSeconds).toBe(0);
    expect(result.state.activeSecondsToday).toBe(0);
  });

  it('跨天重置当日累计并写入新日期键', () => {
    const beforeMidnight = new Date(2026, 11, 23, 23, 59, 50, 0).getTime();
    const afterMidnight = new Date(2026, 11, 24, 0, 0, 0, 0).getTime();
    const initial = createTrackerState(beforeMidnight, 500);
    const started = tick(initial, beforeMidnight);
    expect(started.state.activeSecondsToday).toBe(500);

    const crossed = tick(started.state, afterMidnight);
    expect(crossed.dateChanged).toBe(true);
    expect(crossed.state.dateKey).toBe('2026-12-24');
    expect(crossed.activeDeltaSeconds).toBe(10);
    expect(crossed.state.activeSecondsToday).toBe(10);
  });

  it('跨天后即使首 tick delta 为 0 也清零昨日累计', () => {
    const beforeMidnight = new Date(2026, 11, 23, 23, 59, 0).getTime();
    const afterMidnight = new Date(2026, 11, 24, 0, 10, 0).getTime();
    const initial = createTrackerState(beforeMidnight, 321);
    const result = tick(initial, afterMidnight);
    expect(result.dateChanged).toBe(true);
    expect(result.activeDeltaSeconds).toBe(0);
    expect(result.state.activeSecondsToday).toBe(0);
  });
});
