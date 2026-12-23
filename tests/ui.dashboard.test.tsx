// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ComponentType } from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { installDomMocks } from './helpers/dom-setup';
import {
  createDefaultHistory,
  createDefaultSnapshot,
  createEmptyHistory,
  createMockBridge,
  type MockBridgeController,
} from './helpers/mock-bridge';

let DashboardView: ComponentType;
let controller: MockBridgeController;

beforeAll(async () => {
  installDomMocks();
  controller = createMockBridge();
  window.miao = controller.bridge;
  const module = await import('../src/renderer/src/views/DashboardView');
  DashboardView = module.DashboardView;
});

beforeEach(() => {
  controller.resetCalls();
  controller.setSnapshot(createDefaultSnapshot());
  controller.setHistory(createDefaultHistory());
});

afterEach(() => {
  cleanup();
});

describe('统计面板界面', () => {
  it('渲染标题、状态胶囊、四张数据卡片与最近历史', async () => {
    render(<DashboardView />);

    expect(await screen.findByRole('heading', { name: '喵时 · 今天也辛苦啦' })).toBeInTheDocument();
    expect(screen.getByText('统计中')).toBeInTheDocument();
    expect(screen.getByText('今日活跃时长')).toBeInTheDocument();
    expect(screen.getByText('本周累计')).toBeInTheDocument();
    expect(screen.getByText('当前连续活跃')).toBeInTheDocument();
    expect(screen.getByText('今日提醒次数')).toBeInTheDocument();
    expect(screen.getByText('2 小时')).toBeInTheDocument();
    expect(screen.getByText('30 分钟')).toBeInTheDocument();
    expect(screen.getByText('2 次')).toBeInTheDocument();
    expect(await screen.findByText('今天 · 12月23日')).toBeInTheDocument();
    expect(screen.getByText('提醒 2 次')).toBeInTheDocument();
    expect(screen.getAllByText('1 小时 1 分钟').length).toBeGreaterThanOrEqual(1);
  });

  it('点击设置按钮打开设置窗口', async () => {
    render(<DashboardView />);
    const settingsButton = await screen.findByRole('button', { name: '设置' });
    fireEvent.click(settingsButton);
    expect(controller.calls.openSettings).toBe(1);
  });

  it('点击返回按钮回到小猫桌面', async () => {
    render(<DashboardView />);
    const backButton = await screen.findByRole('button', { name: '返回' });
    fireEvent.click(backButton);
    expect(controller.calls.goBack).toBe(1);
  });

  it('暂停与空数据状态展示对应胶囊和引导文案', async () => {
    const snapshot = createDefaultSnapshot();
    controller.setSnapshot({
      ...snapshot,
      todayActiveSeconds: 0,
      weekActiveSeconds: 0,
      weekDays: snapshot.weekDays.map((day) => ({ ...day, activeSeconds: 0 })),
      continuousActiveSeconds: 0,
      todayReminderCount: 0,
      paused: true,
    });
    controller.setHistory(createEmptyHistory());

    render(<DashboardView />);

    expect(await screen.findByText('已暂停')).toBeInTheDocument();
    expect(await screen.findByText('本周还没有活跃记录')).toBeInTheDocument();
    expect(await screen.findByText('还没有活跃记录')).toBeInTheDocument();
    expect(screen.getByText(/和小猫一起开启今天的专注时光吧/)).toBeInTheDocument();
  });
});
