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

export interface TrayMenuItemTemplate {
  label?: string;
  type?: 'separator';
  click?: () => void;
}

export function buildTrayMenuTemplate(
  state: TrayState,
  actions: TrayActions,
): TrayMenuItemTemplate[] {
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
