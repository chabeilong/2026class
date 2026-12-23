import { describe, expect, it } from 'vitest';

import { computeDraggedPosition, getDefaultPetPosition } from '../src/shared/drag';

describe('drag 自由拖拽坐标', () => {
  it('按光标坐标减去窗口内偏移', () => {
    expect(computeDraggedPosition({ x: 500, y: 400 }, { offsetX: 10, offsetY: 20 })).toEqual({
      x: 490,
      y: 380,
    });
  });

  it('不做任何屏幕边界约束，负坐标原样生效', () => {
    expect(computeDraggedPosition({ x: -500, y: -300 }, { offsetX: 100, offsetY: 50 })).toEqual({
      x: -600,
      y: -350,
    });
  });

  it('支持跨屏与大坐标', () => {
    expect(computeDraggedPosition({ x: 6000, y: 3200 }, { offsetX: 120, offsetY: 80 })).toEqual({
      x: 5880,
      y: 3120,
    });
    expect(computeDraggedPosition({ x: 123456, y: 98765 }, { offsetX: 0, offsetY: 0 })).toEqual({
      x: 123456,
      y: 98765,
    });
  });

  it('小数偏移结果四舍五入为整数', () => {
    expect(computeDraggedPosition({ x: 100, y: 200 }, { offsetX: 10.4, offsetY: 20.6 })).toEqual({
      x: 90,
      y: 179,
    });
  });
});

describe('drag 默认位置', () => {
  it('主屏工作区右下角留出边距', () => {
    expect(
      getDefaultPetPosition(
        { x: 0, y: 0, width: 1920, height: 1080 },
        { width: 320, height: 320 },
        24,
      ),
    ).toEqual({ x: 1576, y: 736 });
  });

  it('支持负坐标的副屏工作区', () => {
    expect(
      getDefaultPetPosition(
        { x: -1920, y: 0, width: 1920, height: 1080 },
        { width: 320, height: 320 },
        24,
      ),
    ).toEqual({ x: -344, y: 736 });
  });
});
