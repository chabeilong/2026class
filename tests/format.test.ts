import { describe, expect, it } from 'vitest';

import { formatCountdown, formatDuration } from '../src/shared/format';

describe('formatDuration', () => {
  it('处理 0 秒与不足一分钟', () => {
    expect(formatDuration(0)).toBe('0 分钟');
    expect(formatDuration(1)).toBe('不到 1 分钟');
    expect(formatDuration(59)).toBe('不到 1 分钟');
    expect(formatDuration(59.9)).toBe('不到 1 分钟');
  });

  it('处理分钟与小时边界', () => {
    expect(formatDuration(60)).toBe('1 分钟');
    expect(formatDuration(3599)).toBe('59 分钟');
    expect(formatDuration(3600)).toBe('1 小时');
    expect(formatDuration(3660)).toBe('1 小时 1 分钟');
    expect(formatDuration(7199)).toBe('1 小时 59 分钟');
    expect(formatDuration(7200)).toBe('2 小时');
  });

  it('处理超过 24 小时', () => {
    expect(formatDuration(24 * 3600)).toBe('24 小时');
    expect(formatDuration(25 * 3600 + 65)).toBe('25 小时 1 分钟');
  });

  it('处理负数与非有限数', () => {
    expect(formatDuration(-10)).toBe('0 分钟');
    expect(formatDuration(Number.NaN)).toBe('0 分钟');
    expect(formatDuration(Number.POSITIVE_INFINITY)).toBe('0 分钟');
  });
});

describe('formatCountdown', () => {
  it('格式化倒计时为 mm:ss', () => {
    expect(formatCountdown(0)).toBe('00:00');
    expect(formatCountdown(5)).toBe('00:05');
    expect(formatCountdown(59)).toBe('00:59');
    expect(formatCountdown(60)).toBe('01:00');
    expect(formatCountdown(75)).toBe('01:15');
    expect(formatCountdown(45 * 60)).toBe('45:00');
    expect(formatCountdown(3661)).toBe('61:01');
  });

  it('负数与非有限数归零', () => {
    expect(formatCountdown(-5)).toBe('00:00');
    expect(formatCountdown(Number.NaN)).toBe('00:00');
  });
});
