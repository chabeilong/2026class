import { afterEach, describe, expect, it, vi } from 'vitest';

import { startTimerLoop } from '../src/main/timer-loop';

afterEach(() => {
  vi.useRealTimers();
});

describe('timer-loop 定时循环', () => {
  it('首帧采样，之后每 5 秒采样一次，其余秒广播', () => {
    vi.useFakeTimers();
    let now = 1000;
    const samples: number[] = [];
    const broadcasts: number[] = [];

    const stop = startTimerLoop({
      tickMs: 1000,
      sampleEveryMs: 5000,
      now: () => now,
      onSample: (value) => samples.push(value),
      onBroadcast: (value) => broadcasts.push(value),
    });

    for (let tick = 1; tick <= 7; tick += 1) {
      now = 1000 + tick * 1000;
      vi.advanceTimersByTime(1000);
    }

    expect(samples).toEqual([2000, 7000]);
    expect(broadcasts).toEqual([3000, 4000, 5000, 6000, 8000]);

    stop();
    now = 9000;
    vi.advanceTimersByTime(5000);
    expect(samples).toEqual([2000, 7000]);
    expect(broadcasts).toEqual([3000, 4000, 5000, 6000, 8000]);
  });
});
