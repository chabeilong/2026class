import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { app, BrowserWindow, screen, type WebContents } from 'electron';

import { APP_NAME } from '../shared/constants';
import { getDefaultPetPosition } from '../shared/drag';
import type { WindowPosition } from '../shared/types';
import { logger } from './logger';
import {
  planSettingsOpen,
  type SettingsOrigin,
  shouldReopenDashboardAfterSettingsClose,
} from './window-flow';

export type RendererRoute = 'pet' | 'dashboard' | 'settings';

export const PET_WINDOW_SIZE = { width: 340, height: 400 };
export const DASHBOARD_WINDOW_SIZE = { width: 920, height: 800 };
export const SETTINGS_WINDOW_SIZE = { width: 720, height: 800 };

const PRELOAD_PATH = join(__dirname, '../preload/index.js');
const RENDERER_HTML_PATH = join(__dirname, '../renderer/index.html');
const ICON_PATH = join(__dirname, '../../resources/icon.png');
const WINDOW_ICON = existsSync(ICON_PATH) ? ICON_PATH : undefined;

function routeHash(route: RendererRoute): string {
  return `/${route}`;
}

export class WindowManager {
  private petWindow: BrowserWindow | null = null;
  private dashboardWindow: BrowserWindow | null = null;
  private settingsWindow: BrowserWindow | null = null;
  private dashboardReady = false;
  private settingsReady = false;
  private settingsReturnToDashboard = false;
  private settingsBackRequested = false;
  private quitting = false;
  private petVisible = true;

  markQuitting(): void {
    this.quitting = true;
  }

  openSettingsFromSender(sender: WebContents): void {
    const senderWindow = BrowserWindow.fromWebContents(sender);
    const origin: SettingsOrigin =
      senderWindow !== null && senderWindow === this.dashboardWindow ? 'dashboard' : 'pet';
    this.openSettings(origin);
  }

  goBack(sender: WebContents): void {
    const window = BrowserWindow.fromWebContents(sender);
    if (!window || window === this.getPetWindow()) {
      return;
    }
    if (window === this.settingsWindow) {
      this.settingsBackRequested = true;
      window.close();
      return;
    }
    if (window === this.dashboardWindow) {
      window.close();
    }
  }

  isPetVisible(): boolean {
    return this.petVisible;
  }

  getPetWindow(): BrowserWindow | null {
    if (this.petWindow && !this.petWindow.isDestroyed()) {
      return this.petWindow;
    }
    return null;
  }

  getDefaultPetPosition(): WindowPosition {
    const workArea = screen.getPrimaryDisplay().workArea;
    return getDefaultPetPosition(workArea, PET_WINDOW_SIZE);
  }

  createPetWindow(position: WindowPosition, alwaysOnTop: boolean): BrowserWindow {
    const existing = this.getPetWindow();
    if (existing) {
      return existing;
    }
    const petWindow = new BrowserWindow({
      x: position.x,
      y: position.y,
      width: PET_WINDOW_SIZE.width,
      height: PET_WINDOW_SIZE.height,
      title: APP_NAME,
      icon: WINDOW_ICON,
      transparent: true,
      frame: false,
      hasShadow: false,
      resizable: false,
      maximizable: false,
      minimizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      alwaysOnTop,
      show: false,
      backgroundColor: '#00000000',
      webPreferences: {
        preload: PRELOAD_PATH,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        backgroundThrottling: false,
      },
    });
    this.petWindow = petWindow;
    this.petVisible = true;
    petWindow.once('ready-to-show', () => {
      if (!petWindow.isDestroyed()) {
        petWindow.show();
      }
    });
    petWindow.on('closed', () => {
      this.petWindow = null;
    });
    this.loadRoute(petWindow, 'pet');
    return petWindow;
  }

  showPetWindow(): void {
    const petWindow = this.getPetWindow();
    if (!petWindow) {
      return;
    }
    petWindow.showInactive();
    this.petVisible = true;
  }

  hidePetWindow(): void {
    const petWindow = this.getPetWindow();
    if (!petWindow) {
      return;
    }
    petWindow.hide();
    this.petVisible = false;
  }

  togglePetVisibility(): boolean {
    if (this.petVisible) {
      this.hidePetWindow();
    } else {
      this.showPetWindow();
    }
    return this.petVisible;
  }

  setPetAlwaysOnTop(enabled: boolean): void {
    const petWindow = this.getPetWindow();
    if (petWindow) {
      petWindow.setAlwaysOnTop(enabled);
    }
  }

  resetPetPosition(): WindowPosition {
    const position = this.getDefaultPetPosition();
    const petWindow = this.getPetWindow();
    if (petWindow) {
      petWindow.setPosition(position.x, position.y);
      petWindow.showInactive();
      this.petVisible = true;
    }
    return position;
  }

  openDashboard(): void {
    const existing = this.dashboardWindow;
    if (existing && !existing.isDestroyed()) {
      if (existing.isMinimized()) {
        existing.restore();
      }
      if (this.dashboardReady) {
        existing.show();
        existing.focus();
      }
      return;
    }
    const dashboardWindow = this.createAuxWindow('dashboard', '喵时 · 统计面板', {
      width: DASHBOARD_WINDOW_SIZE.width,
      height: DASHBOARD_WINDOW_SIZE.height,
      minWidth: 760,
      minHeight: 620,
    });
    this.dashboardWindow = dashboardWindow;
    this.dashboardReady = false;
    dashboardWindow.once('ready-to-show', () => {
      if (!dashboardWindow.isDestroyed()) {
        this.dashboardReady = true;
        dashboardWindow.show();
      }
    });
    dashboardWindow.on('closed', () => {
      this.dashboardWindow = null;
      this.dashboardReady = false;
    });
    this.loadRoute(dashboardWindow, 'dashboard');
  }

  openSettings(origin: SettingsOrigin = 'pet'): void {
    const plan = planSettingsOpen(origin);
    if (plan.returnToDashboard) {
      this.settingsReturnToDashboard = true;
    }
    if (plan.closeDashboard) {
      this.closeDashboardWindow();
    }
    const existing = this.settingsWindow;
    if (existing && !existing.isDestroyed()) {
      if (existing.isMinimized()) {
        existing.restore();
      }
      if (this.settingsReady) {
        existing.show();
        existing.focus();
      }
      return;
    }
    const settingsWindow = this.createAuxWindow('settings', '喵时 · 设置', {
      width: SETTINGS_WINDOW_SIZE.width,
      height: SETTINGS_WINDOW_SIZE.height,
      minWidth: 640,
      minHeight: 640,
    });
    this.settingsWindow = settingsWindow;
    this.settingsReady = false;
    settingsWindow.once('ready-to-show', () => {
      if (!settingsWindow.isDestroyed()) {
        this.settingsReady = true;
        settingsWindow.show();
      }
    });
    settingsWindow.on('closed', () => {
      const reopenDashboard = shouldReopenDashboardAfterSettingsClose({
        returnToDashboard: this.settingsReturnToDashboard,
        backRequested: this.settingsBackRequested,
        quitting: this.quitting,
      });
      this.settingsWindow = null;
      this.settingsReady = false;
      this.settingsReturnToDashboard = false;
      this.settingsBackRequested = false;
      if (reopenDashboard) {
        this.openDashboard();
      }
    });
    this.loadRoute(settingsWindow, 'settings');
  }

  private closeDashboardWindow(): void {
    const dashboardWindow = this.dashboardWindow;
    if (dashboardWindow && !dashboardWindow.isDestroyed()) {
      dashboardWindow.close();
    }
    this.dashboardWindow = null;
    this.dashboardReady = false;
  }

  sendToAllWindows(channel: string, payload: unknown): void {
    const windows = [this.petWindow, this.dashboardWindow, this.settingsWindow];
    for (const window of windows) {
      if (window && !window.isDestroyed() && !window.webContents.isDestroyed()) {
        window.webContents.send(channel, payload);
      }
    }
  }

  private createAuxWindow(
    route: RendererRoute,
    title: string,
    size: { width: number; height: number; minWidth: number; minHeight: number },
  ): BrowserWindow {
    const window = new BrowserWindow({
      title,
      icon: WINDOW_ICON,
      width: size.width,
      height: size.height,
      minWidth: size.minWidth,
      minHeight: size.minHeight,
      backgroundColor: '#FFF8EC',
      autoHideMenuBar: true,
      show: false,
      webPreferences: {
        preload: PRELOAD_PATH,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });
    return window;
  }

  private loadRoute(window: BrowserWindow, route: RendererRoute, retried = false): void {
    window.webContents.once(
      'did-fail-load',
      (_event, errorCode, errorDescription, _url, isMainFrame) => {
        if (!isMainFrame || errorCode === -3) {
          return;
        }
        logger.error('windows', `界面加载失败：${route} (${errorCode}) ${errorDescription}`);
        if (!retried && !window.isDestroyed()) {
          this.loadRoute(window, route, true);
        }
      },
    );
    const rendererUrl = process.env['ELECTRON_RENDERER_URL'];
    const target =
      !app.isPackaged && rendererUrl
        ? window.loadURL(`${rendererUrl}#/${route}`)
        : window.loadFile(RENDERER_HTML_PATH, { hash: routeHash(route) });
    void target.catch((error: unknown) => {
      logger.error('windows', `加载界面失败：${route}`, error);
    });
  }
}
