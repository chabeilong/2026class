import { PET_APPEARANCE_OPTIONS } from '../shared/constants';
import type { PetAppearance } from '../shared/types';

export interface TrayState {
  paused: boolean;
  petVisible: boolean;
  petAppearance: PetAppearance;
}

export interface TrayActions {
  openDashboard: () => void;
  openSettings: () => void;
  togglePause: () => void;
  togglePetVisibility: () => void;
  resetPetPosition: () => void;
  setAppearance: (appearance: PetAppearance) => void;
  quit: () => void;
}

export interface TrayMenuItemTemplate {
  label?: string;
  type?: 'separator' | 'radio';
  checked?: boolean;
  click?: () => void;
  submenu?: TrayMenuItemTemplate[];
}

export function buildTrayMenuTemplate(
  state: TrayState,
  actions: TrayActions,
): TrayMenuItemTemplate[] {
  return [
    { label: '打开统计面板', click: () => actions.openDashboard() },
    { label: '设置', click: () => actions.openSettings() },
    {
      label: '形象切换',
      submenu: PET_APPEARANCE_OPTIONS.map((option) => ({
        label: option.name,
        type: 'radio' as const,
        checked: state.petAppearance === option.id,
        click: () => actions.setAppearance(option.id),
      })),
    },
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
