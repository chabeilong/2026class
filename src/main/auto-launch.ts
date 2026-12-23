import { app } from 'electron';

import { logger } from './logger';

export function applyAutoLaunch(enabled: boolean): void {
  if (process.platform !== 'win32' || !app.isPackaged) {
    return;
  }
  app.setLoginItemSettings({
    openAtLogin: enabled,
    path: process.execPath,
  });
  logger.info('auto-launch', enabled ? '已开启开机自启' : '已关闭开机自启');
}
