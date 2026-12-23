import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';

import type { AppPingResult, MiaoBridge } from '../shared/bridge-types';
import { IPC_CHANNELS } from '../shared/channels';
import type { HistoryDay, Settings, TrackerSnapshot } from '../shared/types';

function subscribe<T>(channel: string, listener: (payload: T) => void): () => void {
  const wrapped = (_event: IpcRendererEvent, payload: T): void => {
    listener(payload);
  };
  ipcRenderer.on(channel, wrapped);
  return () => {
    ipcRenderer.removeListener(channel, wrapped);
  };
}

const api: MiaoBridge = {
  ping: async () => (await ipcRenderer.invoke(IPC_CHANNELS.ping)) as AppPingResult,
  getSnapshot: async () => (await ipcRenderer.invoke(IPC_CHANNELS.getSnapshot)) as TrackerSnapshot,
  getHistory: async () => (await ipcRenderer.invoke(IPC_CHANNELS.getHistory)) as HistoryDay[],
  getSettings: async () => (await ipcRenderer.invoke(IPC_CHANNELS.getSettings)) as Settings,
  saveSettings: async (settings: Settings) =>
    (await ipcRenderer.invoke(IPC_CHANNELS.saveSettings, settings)) as Settings,
  resetSettings: async () => (await ipcRenderer.invoke(IPC_CHANNELS.resetSettings)) as Settings,
  dragStart: async (payload) => {
    await ipcRenderer.invoke(IPC_CHANNELS.dragStart, payload);
  },
  dragEnd: async () => {
    await ipcRenderer.invoke(IPC_CHANNELS.dragEnd);
  },
  setIgnoreMouseEvents: async (ignore: boolean) => {
    await ipcRenderer.invoke(IPC_CHANNELS.setIgnoreMouseEvents, ignore);
  },
  showPetContextMenu: async () => {
    await ipcRenderer.invoke(IPC_CHANNELS.showPetContextMenu);
  },
  openDashboard: async () => {
    await ipcRenderer.invoke(IPC_CHANNELS.openDashboard);
  },
  openSettings: async () => {
    await ipcRenderer.invoke(IPC_CHANNELS.openSettings);
  },
  goBack: async () => {
    await ipcRenderer.invoke(IPC_CHANNELS.goBack);
  },
  snoozeReminder: async () =>
    (await ipcRenderer.invoke(IPC_CHANNELS.snoozeReminder)) as TrackerSnapshot,
  dismissReminder: async () =>
    (await ipcRenderer.invoke(IPC_CHANNELS.dismissReminder)) as TrackerSnapshot,
  onSnapshot: (listener) => subscribe<TrackerSnapshot>(IPC_CHANNELS.snapshotUpdated, listener),
  onSettingsUpdated: (listener) => subscribe<Settings>(IPC_CHANNELS.settingsUpdated, listener),
};

contextBridge.exposeInMainWorld('miao', api);
