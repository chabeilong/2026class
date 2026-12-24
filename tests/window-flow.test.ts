import { describe, expect, it } from 'vitest';

import { planSettingsOpen, shouldReopenDashboardAfterSettingsClose } from '../src/main/window-flow';

describe('统计面板与设置窗口切换逻辑', () => {
  it('从统计面板打开设置时关闭统计面板，并在返回时重新显示统计面板', () => {
    const plan = planSettingsOpen('dashboard');
    expect(plan).toEqual({ closeDashboard: true, returnToDashboard: true });
    expect(
      shouldReopenDashboardAfterSettingsClose({
        returnToDashboard: plan.returnToDashboard,
        backRequested: true,
        quitting: false,
      }),
    ).toBe(true);
  });

  it('从托盘/小猫直接打开设置时不关闭统计面板，也不在返回后新建统计面板', () => {
    const plan = planSettingsOpen('pet');
    expect(plan).toEqual({ closeDashboard: false, returnToDashboard: false });
    expect(
      shouldReopenDashboardAfterSettingsClose({
        returnToDashboard: plan.returnToDashboard,
        backRequested: true,
        quitting: false,
      }),
    ).toBe(false);
  });

  it('点击关闭按钮或正在退出应用时不会因返回标记重新弹出统计面板', () => {
    expect(
      shouldReopenDashboardAfterSettingsClose({
        returnToDashboard: true,
        backRequested: false,
        quitting: false,
      }),
    ).toBe(false);
    expect(
      shouldReopenDashboardAfterSettingsClose({
        returnToDashboard: true,
        backRequested: true,
        quitting: true,
      }),
    ).toBe(false);
  });
});
