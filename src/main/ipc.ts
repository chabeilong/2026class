import { app, ipcMain, type IpcMainInvokeEvent, type WebContents } from 'electron';

import { IPC_CHANNELS } from '../shared/channels';
import { booleanSchema, dragStartPayloadSchema, parseSettings } from '../shared/schemas';
import type { DragStartPayload, Settings } from '../shared/types';
import { logger } from './logger';
import type { TrackerService } from './services/tracker-service';

export interface IpcDependencies {
  trackerService: TrackerService;
  saveSettings: (settings: Settings) => Promise<Settings>;
  resetSettings: () => Promise<Settings>;
  openDashboard: () => void;
  openSettings: (sender: WebContents) => void;
  goBack: (sender: WebContents) => void;
  setPetIgnoreMouseEvents: (ignore: boolean) => void;
  startPetDrag: (payload: DragStartPayload) => void;
  endPetDrag: () => void;
  showPetContextMenu: () => void;
}

export function registerIpcHandlers(dependencies: IpcDependencies): void {
  ipcMain.handle(IPC_CHANNELS.ping, () => ({
    status: 'ok',
    appVersion: app.getVersion(),
  }));

  ipcMain.handle(IPC_CHANNELS.getSnapshot, () => dependencies.trackerService.getSnapshot());
  ipcMain.handle(IPC_CHANNELS.getHistory, () => dependencies.trackerService.getHistory());
  ipcMain.handle(IPC_CHANNELS.getSettings, () => dependencies.trackerService.getSettings());

  ipcMain.handle(IPC_CHANNELS.saveSettings, (_event: IpcMainInvokeEvent, raw: unknown) => {
    const settings = parseSettings(raw);
    return dependencies.saveSettings(settings);
  });

  ipcMain.handle(IPC_CHANNELS.resetSettings, () => dependencies.resetSettings());

  ipcMain.handle(IPC_CHANNELS.dragStart, (_event: IpcMainInvokeEvent, raw: unknown) => {
    const payload = dragStartPayloadSchema.parse(raw);
    dependencies.setPetIgnoreMouseEvents(false);
    dependencies.startPetDrag(payload);
  });

  ipcMain.handle(IPC_CHANNELS.dragEnd, () => {
    dependencies.endPetDrag();
  });

  ipcMain.handle(IPC_CHANNELS.setIgnoreMouseEvents, (_event: IpcMainInvokeEvent, raw: unknown) => {
    dependencies.setPetIgnoreMouseEvents(booleanSchema.parse(raw));
  });

  ipcMain.handle(IPC_CHANNELS.showPetContextMenu, () => {
    dependencies.showPetContextMenu();
  });

  ipcMain.handle(IPC_CHANNELS.openDashboard, () => {
    dependencies.openDashboard();
  });

  ipcMain.handle(IPC_CHANNELS.openSettings, (event: IpcMainInvokeEvent) => {
    dependencies.openSettings(event.sender);
  });

  ipcMain.handle(IPC_CHANNELS.goBack, (event: IpcMainInvokeEvent) => {
    dependencies.goBack(event.sender);
  });

  ipcMain.handle(IPC_CHANNELS.snoozeReminder, () => {
    logger.info('ipc', '用户选择稍后提醒');
    return dependencies.trackerService.handleSnooze();
  });

  ipcMain.handle(IPC_CHANNELS.dismissReminder, () => {
    logger.info('ipc', '用户点击知道啦');
    return dependencies.trackerService.handleDismiss();
  });
}
