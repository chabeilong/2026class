export type SettingsOrigin = 'pet' | 'dashboard';

export interface SettingsOpenPlan {
  closeDashboard: boolean;
  returnToDashboard: boolean;
}

export interface SettingsCloseState {
  returnToDashboard: boolean;
  backRequested: boolean;
  quitting: boolean;
}

export function planSettingsOpen(origin: SettingsOrigin): SettingsOpenPlan {
  const fromDashboard = origin === 'dashboard';
  return { closeDashboard: fromDashboard, returnToDashboard: fromDashboard };
}

export function shouldReopenDashboardAfterSettingsClose(state: SettingsCloseState): boolean {
  return state.returnToDashboard && state.backRequested && !state.quitting;
}
