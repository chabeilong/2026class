// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ComponentType } from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { DEFAULT_SETTINGS } from '../src/shared/constants';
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
  controller.setSettings({ ...DEFAULT_SETTINGS });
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

  it('点击形象切换打开卡片，展示三种形象并可点击切换', async () => {
    render(<DashboardView />);

    fireEvent.click(await screen.findByRole('button', { name: '形象切换' }));
    expect(await screen.findByRole('dialog', { name: '形象切换' })).toBeInTheDocument();

    const powerCat = await screen.findByRole('button', { name: '力猫' });
    const cuteCat = screen.getByRole('button', { name: '萌猫' });
    const dazedCat = screen.getByRole('button', { name: '呆猫' });
    expect(powerCat).toHaveAttribute('aria-pressed', 'true');
    expect(cuteCat).toHaveAttribute('aria-pressed', 'false');
    expect(dazedCat).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(dazedCat);

    expect(controller.calls.saveSettings).toHaveLength(1);
    expect(controller.calls.saveSettings[0]?.petAppearance).toBe('black');
    await waitFor(() => {
      expect(dazedCat).toHaveAttribute('aria-pressed', 'true');
    });
    expect(powerCat).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    expect(screen.queryByRole('dialog', { name: '形象切换' })).not.toBeInTheDocument();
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
