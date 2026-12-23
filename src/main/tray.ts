import { existsSync } from 'node:fs';

import { Menu, type MenuItemConstructorOptions, nativeImage, Tray } from 'electron';

import { APP_NAME } from '../shared/constants';
import {
  buildTrayMenuTemplate,
  type TrayActions,
  type TrayMenuItemTemplate,
  type TrayState,
} from './tray-template';

export { buildTrayMenuTemplate };
export type { TrayActions, TrayState };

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
    const template: MenuItemConstructorOptions[] = buildTrayMenuTemplate(state, this.actions);
    this.tray.setContextMenu(Menu.buildFromTemplate(template));
  }

  destroy(): void {
    this.tray.destroy();
  }
}

export type { TrayMenuItemTemplate };
