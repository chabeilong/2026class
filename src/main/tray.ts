import { existsSync } from 'node:fs';

import { Menu, type MenuItemConstructorOptions, nativeImage, Tray } from 'electron';

import { APP_NAME } from '../shared/constants';

export interface TrayState {
  paused: boolean;
  petVisible: boolean;
}

export interface TrayActions {
  openDashboard: () => void;
  openSettings: () => void;
  togglePause: () => void;
  togglePetVisibility: () => void;
  resetPetPosition: () => void;
  quit: () => void;
}

export function buildTrayMenuTemplate(
  state: TrayState,
  actions: TrayActions,
): MenuItemConstructorOptions[] {
  return [
    { label: '打开统计面板', click: () => actions.openDashboard() },
    { label: '设置', click: () => actions.openSettings() },
    { type: 'separator' },
    {
      label: state.paused ? '恢复统计' : '暂停统计',
      click: () => actions.togglePause(),
    },
    {
      label: state.petVisible ? '隐藏小猫' : '显示小猫',
      click: () => actions.togglePetVisibility(),
    },
    { label: '重置宠物位置', click: () => actions.resetPetPosition() },
    { type: 'separator' },
    { label: '退出喵时', click: () => actions.quit() },
  ];
}

export class MiaoTray {
  private readonly tray: Tray;
  private readonly actions: TrayActions;

  constructor(iconPath: string, initialState: TrayState, actions: TrayActions) {
    this.actions = actions;
    const image = existsSync(iconPath)
      ? nativeImage.createFromPath(iconPath)
      : nativeImage.createEmpty();
    this.tray = new Tray(image);
    this.tray.setToolTip(APP_NAME);
    this.refresh(initialState);
  }

  refresh(state: TrayState): void {
    this.tray.setContextMenu(Menu.buildFromTemplate(buildTrayMenuTemplate(state, this.actions)));
  }

  destroy(): void {
    this.tray.destroy();
  }
}
