// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ComponentType } from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  DEFAULT_SETTINGS,
  DOUBLE_CLICK_WINDOW_MS,
  SINGLE_CLICK_DELAY_MS,
} from '../src/shared/constants';
import { installDomMocks } from './helpers/dom-setup';
import {
  createDefaultSnapshot,
  createMockBridge,
  type MockBridgeController,
} from './helpers/mock-bridge';

let PetView: ComponentType;
let controller: MockBridgeController;

const CAT_CLICK = { button: 0, pointerId: 1, clientX: 20, clientY: 20 } as const;

function clickCat(catButton: HTMLElement): void {
  fireEvent.pointerDown(catButton, CAT_CLICK);
  fireEvent.pointerUp(catButton, CAT_CLICK);
}

function advanceClickTimers(ms: number): void {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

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
  controller.setSettings({ ...DEFAULT_SETTINGS });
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

  it('根据设置展示对应小猫形象并响应设置更新', async () => {
    controller.setSettings({ ...DEFAULT_SETTINGS, petAppearance: 'black' });
    render(<PetView />);

    await waitFor(() => {
      expect(screen.getByRole('img', { name: '喵时小猫' })).toHaveAttribute(
        'data-appearance',
        'black',
      );
    });

    act(() => {
      controller.emitSettings({ ...DEFAULT_SETTINGS, petAppearance: 'white' });
    });
    expect(screen.getByRole('img', { name: '喵时小猫' })).toHaveAttribute(
      'data-appearance',
      'white',
    );
  });

  it('力猫（橘白）显示肌肉线条，其他形象不显示', async () => {
    const { container } = render(<PetView />);
    await screen.findByRole('img', { name: '喵时小猫' });
    expect(container.querySelectorAll('[data-feature="muscle-line"]')).toHaveLength(1);

    act(() => {
      controller.emitSettings({ ...DEFAULT_SETTINGS, petAppearance: 'white' });
    });
    expect(container.querySelector('[data-feature="muscle-line"]')).toBeNull();

    act(() => {
      controller.emitSettings({ ...DEFAULT_SETTINGS, petAppearance: 'black' });
    });
    expect(container.querySelector('[data-feature="muscle-line"]')).toBeNull();
  });

  it('呆猫采用蹲坐、伸直前腿、绿色竖瞳、奔驰嘴与绕脚尾巴造型', async () => {
    controller.setSettings({ ...DEFAULT_SETTINGS, petAppearance: 'black' });
    const { container } = render(<PetView />);

    await waitFor(() => {
      expect(screen.getByRole('img', { name: '喵时小猫' })).toHaveAttribute(
        'data-appearance',
        'black',
      );
    });
    const cat = screen.getByRole('img', { name: '喵时小猫' });
    expect(cat).toHaveAttribute('data-pose', 'sitting');
    expect(container.querySelectorAll('[data-feature="straight-front-leg"]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-feature="vertical-pupil"]')).toHaveLength(2);
    expect(container.querySelector('[data-feature="mercedes-mouth"]')).not.toBeNull();
    expect(container.querySelector('[data-feature="wrapped-tail"]')).not.toBeNull();
  });

  it('单击力猫保持睁眼不眨眼并弹出哑铃效果，不出现爱心', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const { container } = render(<PetView />);
    const catButton = await screen.findByRole('button', { name: /喵时小猫/ });
    vi.useFakeTimers();
    try {
      clickCat(catButton);
      advanceClickTimers(SINGLE_CLICK_DELAY_MS - 1);
      expect(container.querySelector('[data-feature="pet-dumbbell"]')).toBeNull();

      advanceClickTimers(1);
      expect(container.querySelectorAll('[data-feature="dumbbell"]')).toHaveLength(2);
      expect(container.querySelector('[data-feature="pet-dumbbell"]')).not.toBeNull();
      const eyes = container.querySelector('[data-feature="cat-eyes"]');
      expect(eyes?.getAttribute('class') ?? '').not.toContain('animate-cat-blink');
      expect(eyes?.querySelectorAll('ellipse')).toHaveLength(2);
      expect(container.querySelector('[data-feature="pet-heart"]')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('切换形象后单击抽取该形象的专用台词', async () => {
    controller.setSettings({ ...DEFAULT_SETTINGS, petAppearance: 'black' });
    vi.spyOn(Math, 'random').mockReturnValue(0.99);
    render(<PetView />);
    const catButton = await screen.findByRole('button', { name: /喵时小猫/ });
    vi.useFakeTimers();
    try {
      clickCat(catButton);
      advanceClickTimers(SINGLE_CLICK_DELAY_MS);
      expect(screen.getByText('进食=ΦωΦ=')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('单击小猫弹出随机台词气泡', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<PetView />);

    const catButton = await screen.findByRole('button', { name: /喵时小猫/ });
    vi.useFakeTimers();
    try {
      clickCat(catButton);
      advanceClickTimers(SINGLE_CLICK_DELAY_MS);
      expect(screen.getByText('工作累了就看看我吧，喵～')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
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
      advanceClickTimers(DOUBLE_CLICK_WINDOW_MS - 200);
      expect(controller.calls.openDashboard).toBe(0);

      clickCat(catButton);
      expect(controller.calls.openDashboard).toBe(1);

      advanceClickTimers(SINGLE_CLICK_DELAY_MS + 1);
      expect(screen.queryByText('工作累了就看看我吧，喵～')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('两次点击间隔超过双击窗口时判定为两次独立单击', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<PetView />);
    const catButton = await screen.findByRole('button', { name: /喵时小猫/ });

    vi.useFakeTimers();
    try {
      const beyondWindow = Math.max(DOUBLE_CLICK_WINDOW_MS, SINGLE_CLICK_DELAY_MS) + 1;
      clickCat(catButton);
      advanceClickTimers(beyondWindow);
      expect(controller.calls.openDashboard).toBe(0);
      expect(screen.getByText('工作累了就看看我吧，喵～')).toBeInTheDocument();

      clickCat(catButton);
      advanceClickTimers(beyondWindow);
      expect(controller.calls.openDashboard).toBe(0);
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

  it('拖动底部计时器同样可以移动窗口，且单击不会触发台词或统计面板', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<PetView />);
    const ring = await screen.findByRole('img', { name: '距离下次休息还有 10:00' });
    expect(ring).toHaveAttribute('data-pet-hit', 'true');

    fireEvent.pointerDown(ring, { button: 0, pointerId: 1, clientX: 30, clientY: 30 });
    fireEvent.pointerMove(ring, { pointerId: 1, clientX: 50, clientY: 50 });
    expect(controller.calls.dragStart).toEqual([{ offsetX: 30, offsetY: 30 }]);
    fireEvent.pointerUp(ring, { pointerId: 1, clientX: 50, clientY: 50 });
    expect(controller.calls.dragEnd).toBe(1);

    controller.resetCalls();
    vi.useFakeTimers();
    try {
      fireEvent.pointerDown(ring, { button: 0, pointerId: 2, clientX: 30, clientY: 30 });
      fireEvent.pointerUp(ring, { pointerId: 2, clientX: 30, clientY: 30 });
      fireEvent.pointerDown(ring, { button: 0, pointerId: 2, clientX: 30, clientY: 30 });
      fireEvent.pointerUp(ring, { pointerId: 2, clientX: 30, clientY: 30 });
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(controller.calls.openDashboard).toBe(0);
      expect(screen.queryByText('工作累了就看看我吧，喵～')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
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
