export const IPC_PING = 'app:ping';

export const IPC_CHANNELS = {
  ping: IPC_PING,
  getSnapshot: 'tracker:get-snapshot',
  getHistory: 'stats:get-history',
  getSettings: 'settings:get',
  saveSettings: 'settings:save',
  resetSettings: 'settings:reset',
  dragStart: 'pet:drag-start',
  dragEnd: 'pet:drag-end',
  setIgnoreMouseEvents: 'pet:set-ignore-mouse-events',
  showPetContextMenu: 'pet:show-context-menu',
  openDashboard: 'window:open-dashboard',
  openSettings: 'window:open-settings',
  goBack: 'window:go-back',
  snoozeReminder: 'reminder:snooze',
  dismissReminder: 'reminder:dismiss',
  snapshotUpdated: 'tracker:snapshot',
  settingsUpdated: 'settings:updated',
} as const;

export type IpcChannel = (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS];
