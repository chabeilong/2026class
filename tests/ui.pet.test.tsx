// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ComponentType } from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { installDomMocks } from './helpers/dom-setup';
import {
  createDefaultSnapshot,
  createMockBridge,
  type MockBridgeController,
} from './helpers/mock-bridge';

let PetView: ComponentType;
let controller: MockBridgeController;

beforeAll(async () => {
  installDomMocks();
  controller = createMockBridge();
  window.miao = controller.bridge;
  const module = await import('../src/renderer/src/views/PetView');
  PetView = module.PetView;
});

beforeEach(() => {
  controller.resetCalls();
  controller.setSnapshot(createDefaultSnapshot());
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('宠物悬浮窗界面', () => {
  it('渲染小猫、倒计时进度环与悬停信息', async () => {
    render(<PetView />);

    expect(await screen.findByRole('img', { name: '喵时小猫' })).toBeInTheDocument();
    expect(await screen.findByRole('img', { name: '距离下次休息还有 10:00' })).toBeInTheDocument();

    const catButton = screen.getByRole('button', { name: /喵时小猫/ });
    fireEvent.pointerEnter(catButton);
    expect(await screen.findByText(/今日活跃 1 小时 1 分钟/)).toBeInTheDocument();
    expect(screen.getByText('距休息 10:00')).toBeInTheDocument();
    fireEvent.pointerLeave(catButton);
    expect(screen.queryByText(/今日活跃 1 小时 1 分钟/)).not.toBeInTheDocument();
  });

  it('单击小猫弹出随机台词气泡', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<PetView />);

    const catButton = await screen.findByRole('button', { name: /喵时小猫/ });
    fireEvent.pointerDown(catButton, {
      button: 0,
      pointerId: 1,
      clientX: 20,
      clientY: 20,
    });
    fireEvent.pointerUp(catButton, {
      pointerId: 1,
      clientX: 20,
      clientY: 20,
    });

    expect(
      await screen.findByText('喵～今天也要加油呀！', {}, { timeout: 1500 }),
    ).toBeInTheDocument();
  });

  it('双击小猫打开统计面板', async () => {
    render(<PetView />);
    const catButton = await screen.findByRole('button', { name: /喵时小猫/ });

    fireEvent.pointerDown(catButton, { button: 0, pointerId: 1, clientX: 20, clientY: 20 });
    fireEvent.pointerUp(catButton, { pointerId: 1, clientX: 20, clientY: 20 });
    fireEvent.pointerDown(catButton, { button: 0, pointerId: 1, clientX: 20, clientY: 20 });
    fireEvent.pointerUp(catButton, { pointerId: 1, clientX: 20, clientY: 20 });

    expect(controller.calls.openDashboard).toBe(1);
  });

  it('两次点击间隔 300ms 仍判定为双击并取消单击台词', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<PetView />);
    const catButton = await screen.findByRole('button', { name: /喵时小猫/ });

    vi.useFakeTimers();
    try {
      fireEvent.pointerDown(catButton, { button: 0, pointerId: 1, clientX: 20, clientY: 20 });
      fireEvent.pointerUp(catButton, { pointerId: 1, clientX: 20, clientY: 20 });
      act(() => {
        vi.advanceTimersByTime(300);
      });
      expect(controller.calls.openDashboard).toBe(0);

      fireEvent.pointerDown(catButton, { button: 0, pointerId: 1, clientX: 20, clientY: 20 });
      fireEvent.pointerUp(catButton, { pointerId: 1, clientX: 20, clientY: 20 });
      expect(controller.calls.openDashboard).toBe(1);

      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(screen.queryByText('喵～今天也要加油呀！')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('按住小猫移动超过阈值触发自由拖拽并松手结束', async () => {
    render(<PetView />);
    const catButton = await screen.findByRole('button', { name: /喵时小猫/ });

    fireEvent.pointerDown(catButton, {
      button: 0,
      pointerId: 1,
      clientX: 50,
      clientY: 60,
    });
    fireEvent.pointerMove(catButton, {
      pointerId: 1,
      clientX: 70,
      clientY: 80,
    });

    expect(controller.calls.dragStart).toEqual([{ offsetX: 50, offsetY: 60 }]);
    expect(controller.calls.openDashboard).toBe(0);

    fireEvent.pointerUp(catButton, {
      pointerId: 1,
      clientX: 70,
      clientY: 80,
    });
    expect(controller.calls.dragEnd).toBe(1);
  });

  it('提醒时展示举牌气泡并响应稍后提醒与知道啦', async () => {
    controller.setSnapshot({ ...createDefaultSnapshot(), petState: 'reminding' });
    render(<PetView />);

    expect(await screen.findByText('喵，该休息一下啦')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '稍后提醒' }));
    expect(controller.calls.snoozeReminder).toBe(1);

    act(() => {
      controller.emitSnapshot({ ...createDefaultSnapshot(), petState: 'reminding' });
    });
    const dismissButton = await screen.findByRole('button', { name: '知道啦' });
    fireEvent.click(dismissButton);
    expect(controller.calls.dismissReminder).toBe(1);
  });
});
