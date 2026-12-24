import { describe, expect, it } from 'vitest';

import {
  buildTrayMenuTemplate,
  type TrayActions,
  type TrayMenuItemTemplate,
  type TrayState,
} from '../src/main/tray-template';

function createActions(): { actions: TrayActions; invoked: string[] } {
  const invoked: string[] = [];
  const actions: TrayActions = {
    openDashboard: () => invoked.push('openDashboard'),
    openSettings: () => invoked.push('openSettings'),
    togglePause: () => invoked.push('togglePause'),
    togglePetVisibility: () => invoked.push('togglePetVisibility'),
    resetPetPosition: () => invoked.push('resetPetPosition'),
    setAppearance: (appearance) => invoked.push(`setAppearance:${appearance}`),
    quit: () => invoked.push('quit'),
  };
  return { actions, invoked };
}

function findItem(template: TrayMenuItemTemplate[], label: string): TrayMenuItemTemplate {
  const item = template.find((entry) => entry.label === label);
  if (!item) {
    throw new Error(`未找到托盘菜单项：${label}`);
  }
  return item;
}

describe('托盘菜单模板', () => {
  it('包含统计、设置、形象切换、暂停、显隐、重置位置与退出，并正确分隔', () => {
    const { actions } = createActions();
    const state: TrayState = { paused: false, petVisible: true, petAppearance: 'orange' };
    const template = buildTrayMenuTemplate(state, actions);

    expect(template.map((item) => item.label ?? '---')).toEqual([
      '打开统计面板',
      '设置',
      '形象切换',
      '---',
      '暂停统计',
      '隐藏小猫',
      '重置宠物位置',
      '---',
      '退出喵时',
    ]);
    expect(template.filter((item) => item.type === 'separator')).toHaveLength(2);
  });

  it('形象切换子菜单展示三种形象并标记当前形象', () => {
    const { actions, invoked } = createActions();
    const template = buildTrayMenuTemplate(
      { paused: false, petVisible: true, petAppearance: 'black' },
      actions,
    );
    const submenu = findItem(template, '形象切换').submenu ?? [];
    expect(submenu.map((item) => item.label)).toEqual(['力猫', '萌猫', '呆猫']);
    expect(submenu.map((item) => item.checked)).toEqual([false, false, true]);

    submenu[1]?.click?.();
    expect(invoked).toEqual(['setAppearance:white']);
  });

  it('暂停与显示状态变化时更新菜单文案', () => {
    const { actions } = createActions();
    const template = buildTrayMenuTemplate(
      { paused: true, petVisible: false, petAppearance: 'white' },
      actions,
    );
    const labels = template.map((item) => item.label);
    expect(labels).toContain('恢复统计');
    expect(labels).toContain('显示小猫');
    expect(labels).not.toContain('暂停统计');
    expect(labels).not.toContain('隐藏小猫');
  });

  it('点击菜单项触发对应动作，重置宠物位置可用', () => {
    const { actions, invoked } = createActions();
    const template = buildTrayMenuTemplate(
      { paused: false, petVisible: true, petAppearance: 'orange' },
      actions,
    );

    findItem(template, '打开统计面板').click?.();
    findItem(template, '设置').click?.();
    findItem(template, '暂停统计').click?.();
    findItem(template, '隐藏小猫').click?.();
    findItem(template, '重置宠物位置').click?.();
    findItem(template, '退出喵时').click?.();

    expect(invoked).toEqual([
      'openDashboard',
      'openSettings',
      'togglePause',
      'togglePetVisibility',
      'resetPetPosition',
      'quit',
    ]);
  });
});
