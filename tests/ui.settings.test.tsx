// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ComponentType } from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { DEFAULT_SETTINGS } from '../src/shared/constants';
import { installDomMocks } from './helpers/dom-setup';
import { createMockBridge, type MockBridgeController } from './helpers/mock-bridge';

let SettingsView: ComponentType;
let controller: MockBridgeController;

beforeAll(async () => {
  installDomMocks();
  controller = createMockBridge();
  window.miao = controller.bridge;
  const module = await import('../src/renderer/src/views/SettingsView');
  SettingsView = module.SettingsView;
});

beforeEach(() => {
  controller.resetCalls();
  controller.setSettings({ ...DEFAULT_SETTINGS });
});

afterEach(() => {
  cleanup();
});

describe('设置窗口界面', () => {
  it('渲染三组设置卡片、四个滑杆与四个开关', async () => {
    render(<SettingsView />);

    expect(await screen.findByRole('heading', { name: '喵时 · 设置' })).toBeInTheDocument();
    expect(await screen.findByText('休息提醒')).toBeInTheDocument();
    expect(screen.getByText('活跃判定')).toBeInTheDocument();
    expect(screen.getByText('外观与行为')).toBeInTheDocument();
    expect(screen.getAllByRole('slider')).toHaveLength(4);
    expect(screen.getByRole('switch', { name: '始终置顶' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(screen.getByRole('switch', { name: '开机自启' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(screen.getByRole('switch', { name: '暂停统计' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    expect(screen.getByRole('button', { name: /恢复默认/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /保存设置/ })).toBeInTheDocument();
  });

  it('切换开关后保存会提交新设置并显示成功提示', async () => {
    render(<SettingsView />);

    const pausedSwitch = await screen.findByRole('switch', { name: '暂停统计' });
    fireEvent.click(pausedSwitch);
    await waitFor(() => {
      expect(pausedSwitch).toHaveAttribute('aria-checked', 'true');
    });

    fireEvent.click(screen.getByRole('button', { name: /保存设置/ }));

    expect(await screen.findByText(/设置已保存/)).toBeInTheDocument();
    expect(controller.calls.saveSettings).toHaveLength(1);
    expect(controller.calls.saveSettings[0]).toMatchObject({
      ...DEFAULT_SETTINGS,
      paused: true,
    });
  });

  it('恢复默认会调用重置接口并提示恢复成功', async () => {
    render(<SettingsView />);

    const resetButton = await screen.findByRole('button', { name: /恢复默认/ });
    fireEvent.click(resetButton);

    expect(await screen.findByText('已恢复默认设置')).toBeInTheDocument();
    expect(controller.calls.resetSettings).toBe(1);
  });

  it('点击返回按钮回到小猫桌面', async () => {
    render(<SettingsView />);

    const backButton = await screen.findByRole('button', { name: '返回' });
    fireEvent.click(backButton);

    expect(controller.calls.goBack).toBe(1);
  });
});
