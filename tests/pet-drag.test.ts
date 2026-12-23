import { afterEach, describe, expect, it, vi } from 'vitest';

import { PetDragController } from '../src/main/pet-drag';
import type { WindowPosition } from '../src/shared/types';

afterEach(() => {
  vi.useRealTimers();
});

describe('PetDragController 自由拖拽', () => {
  it('按光标实时移动窗口（无边界约束）并在松开时保存最终位置', () => {
    vi.useFakeTimers();
    let cursor: WindowPosition = { x: 100, y: 200 };
    const moves: WindowPosition[] = [];
    const saves: WindowPosition[] = [];
    const states: boolean[] = [];
    const controller = new PetDragController({
      frameIntervalMs: 16,
      getCursorPosition: () => cursor,
      movePetWindow: (position) => moves.push(position),
      savePosition: (position) => saves.push(position),
      onDragStateChange: (dragging) => states.push(dragging),
    });

    controller.start({ offsetX: 10, offsetY: 20 });
    expect(controller.isDragging()).toBe(true);
    expect(moves).toEqual([{ x: 90, y: 180 }]);

    cursor = { x: -200, y: -50 };
    vi.advanceTimersByTime(16);
    expect(moves[moves.length - 1]).toEqual({ x: -210, y: -70 });

    cursor = { x: 5000, y: 3000 };
    vi.advanceTimersByTime(32);
    expect(moves[moves.length - 1]).toEqual({ x: 4990, y: 2980 });

    const finalPosition = controller.end();
    expect(finalPosition).toEqual({ x: 4990, y: 2980 });
    expect(saves).toEqual([{ x: 4990, y: 2980 }]);
    expect(states).toEqual([true, false]);
    expect(controller.isDragging()).toBe(false);

    const movesAfterEnd = moves.length;
    vi.advanceTimersByTime(100);
    expect(moves.length).toBe(movesAfterEnd);
  });

  it('结束拖拽时即使定时器未再次触发也使用最新光标位置保存', () => {
    vi.useFakeTimers();
    let cursor: WindowPosition = { x: 10, y: 20 };
    const saves: WindowPosition[] = [];
    const controller = new PetDragController({
      getCursorPosition: () => cursor,
      movePetWindow: () => undefined,
      savePosition: (position) => saves.push(position),
    });

    controller.start({ offsetX: 0, offsetY: 0 });
    cursor = { x: 888, y: 999 };
    const result = controller.end();
    expect(result).toEqual({ x: 888, y: 999 });
    expect(saves).toEqual([{ x: 888, y: 999 }]);
  });

  it('未在拖拽时调用 end 返回 null 且不保存', () => {
    const saves: WindowPosition[] = [];
    const controller = new PetDragController({
      getCursorPosition: () => ({ x: 0, y: 0 }),
      movePetWindow: () => undefined,
      savePosition: (position) => saves.push(position),
    });

    expect(controller.end()).toBeNull();
    expect(saves).toEqual([]);
  });

  it('重复 start 会停止旧定时器并重置偏移量', () => {
    vi.useFakeTimers();
    let cursor: WindowPosition = { x: 100, y: 100 };
    const moves: WindowPosition[] = [];
    const controller = new PetDragController({
      frameIntervalMs: 16,
      getCursorPosition: () => cursor,
      movePetWindow: (position) => moves.push(position),
      savePosition: () => undefined,
    });

    controller.start({ offsetX: 10, offsetY: 10 });
    controller.start({ offsetX: 20, offsetY: 20 });
    expect(moves[moves.length - 1]).toEqual({ x: 80, y: 80 });

    const beforeTick = moves.length;
    cursor = { x: 150, y: 150 };
    vi.advanceTimersByTime(16);
    expect(moves.length).toBe(beforeTick + 1);
    expect(moves[moves.length - 1]).toEqual({ x: 130, y: 130 });
    controller.end();
  });
});
