import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { app, dialog, Menu, Notification, powerMonitor, screen } from 'electron';

import { IPC_CHANNELS } from '../shared/channels';
import { APP_ID, APP_NAME, DEFAULT_SETTINGS } from '../shared/constants';
import type { Settings, TrackerSnapshot } from '../shared/types';
import { applyAutoLaunch } from './auto-launch';
import { migrateLegacyDatabase, resolveDatabaseLocation } from './data-path';
import { type AppDatabase, openDatabase } from './db/client';
import { runMigrations } from './db/migrate';
import { MiaoRepository } from './db/repository';
import { registerIpcHandlers } from './ipc';
import { logger } from './logger';
import { PetDragController } from './pet-drag';
import { TrackerService } from './services/tracker-service';
import { startTimerLoop } from './timer-loop';
import { buildTrayMenuTemplate, MiaoTray, type TrayActions } from './tray';
import { WindowManager } from './windows';

let database: AppDatabase | null = null;
let trackerService: TrackerService | null = null;
let windowManager: WindowManager | null = null;
let tray: MiaoTray | null = null;
let dragController: PetDragController | null = null;
let stopTimerLoop: (() => void) | null = null;

const USER_DATA_ARG_PREFIX = '--user-data-dir=';

function getUserDataOverride(): string | null {
  const override = process.argv.find((arg) => arg.startsWith(USER_DATA_ARG_PREFIX));
  return override ? override.slice(USER_DATA_ARG_PREFIX.length) : null;
}

function applyUserDataOverride(): void {
  const override = getUserDataOverride();
  if (override) {
    app.setPath('userData', override);
  }
}

applyUserDataOverride();

function resolveWasmPath(): string {
  const candidates = [
    join(app.getAppPath(), 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm'),
    join(process.cwd(), 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm'),
    join(process.resourcesPath, 'app', 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm'),
  ];
  return candidates.find((candidate) => existsSync(candidate)) ?? candidates[0] ?? '';
}

function resolveIconPath(fileName: string): string {
  return join(app.getAppPath(), 'resources', fileName);
}

async function startApplication(): Promise<void> {
  app.setAppUserModelId(APP_ID);

  const overrideDir = getUserDataOverride();
  const location = resolveDatabaseLocation({
    isPackaged: app.isPackaged,
    execPath: process.execPath,
    userDataDir: app.getPath('userData'),
    overrideDir,
  });
  if (migrateLegacyDatabase(location.legacyFilePath, location.filePath)) {
    logger.info('main', `已把旧数据库迁移到便携数据目录：${location.filePath}`);
  }
  logger.info('main', `数据库路径：${location.filePath}`);
  const opened = await openDatabase({
    filePath: location.filePath,
    wasmPath: resolveWasmPath(),
  });
  database = opened.database;
  if (opened.recoveredFromCorruption) {
    logger.warn('main', '检测到损坏的数据库文件，已备份并重建');
  }
  runMigrations(database);
  const repository = new MiaoRepository(database);
  const initialSettings = repository.getSettings();

  const manager = new WindowManager();
  windowManager = manager;
  const savedPosition = repository.getWindowPosition();
  const initialPosition = savedPosition ?? manager.getDefaultPetPosition();
  manager.createPetWindow(initialPosition, initialSettings.alwaysOnTop);
  if (!savedPosition) {
    repository.saveWindowPosition(initialPosition);
  }

  const broadcaster = {
    broadcastSnapshot: (snapshot: TrackerSnapshot): void => {
      manager.sendToAllWindows(IPC_CHANNELS.snapshotUpdated, snapshot);
    },
    broadcastSettings: (settings: Settings): void => {
      manager.sendToAllWindows(IPC_CHANNELS.settingsUpdated, settings);
    },
  };

  const notifier = {
    notifyReminder: (title: string, body: string): void => {
      if (!Notification.isSupported()) {
        return;
      }
      const soundEnabled = service.getSettings().soundEnabled;
      new Notification({ title, body, silent: !soundEnabled }).show();
    },
  };

  const service = new TrackerService({
    repository,
    power: { getIdleTimeSeconds: () => powerMonitor.getSystemIdleTime() },
    notifier,
    broadcaster,
  });
  trackerService = service;

  const refreshTray = (): void => {
    tray?.refresh({
      paused: service.getSettings().paused,
      petVisible: manager.isPetVisible(),
      petAppearance: service.getSettings().petAppearance,
    });
  };

  const applySettingsSideEffects = (settings: Settings): void => {
    applyAutoLaunch(settings.launchAtLogin);
    manager.setPetAlwaysOnTop(settings.alwaysOnTop);
    refreshTray();
  };

  const askResumePrevious = async (): Promise<boolean> => {
    const options = {
      type: 'question' as const,
      title: APP_NAME,
      message: '是否继续上次的时间？',
      detail: '选择“是”会接着暂停前的剩余时间继续计时；选择“否”会重新计时。',
      buttons: ['是', '否'],
      defaultId: 0,
      cancelId: 1,
      noLink: true,
    };
    const petWindow = manager.getPetWindow();
    const result =
      petWindow !== null
        ? await dialog.showMessageBox(petWindow, options)
        : await dialog.showMessageBox(options);
    return result.response === 0;
  };

  const saveSettingsFromUser = async (next: Settings, isReset = false): Promise<Settings> => {
    const previous = service.getSettings();
    const resuming = previous.paused && !next.paused;
    const keepContinuous = resuming ? await askResumePrevious() : false;
    const saved = isReset
      ? service.resetSettings(Date.now(), { keepContinuousOnResume: keepContinuous })
      : service.saveSettings(next, Date.now(), { keepContinuousOnResume: keepContinuous });
    applySettingsSideEffects(saved);
    return saved;
  };

  const controller = new PetDragController({
    getCursorPosition: () => screen.getCursorScreenPoint(),
    movePetWindow: (position) => {
      const petWindow = manager.getPetWindow();
      if (petWindow) {
        petWindow.setPosition(position.x, position.y);
      }
    },
    savePosition: (position) => {
      repository.saveWindowPosition(position);
      service.flush();
    },
  });
  dragController = controller;

  const trayActions: TrayActions = {
    openDashboard: () => manager.openDashboard(),
    openSettings: () => manager.openSettings(),
    togglePause: () => {
      const current = service.getSettings();
      void saveSettingsFromUser({ ...current, paused: !current.paused });
    },
    togglePetVisibility: () => {
      manager.togglePetVisibility();
      refreshTray();
    },
    resetPetPosition: () => {
      const position = manager.resetPetPosition();
      repository.saveWindowPosition(position);
      service.flush();
    },
    setAppearance: (appearance) => {
      const current = service.getSettings();
      if (current.petAppearance !== appearance) {
        const saved = service.saveSettings({ ...current, petAppearance: appearance });
        applySettingsSideEffects(saved);
      }
    },
    quit: () => {
      app.quit();
    },
  };

  const showPetContextMenu = (): void => {
    const menu = Menu.buildFromTemplate(
      buildTrayMenuTemplate(
        {
          paused: service.getSettings().paused,
          petVisible: manager.isPetVisible(),
          petAppearance: service.getSettings().petAppearance,
        },
        trayActions,
      ),
    );
    menu.popup({ window: manager.getPetWindow() ?? undefined });
  };

  tray = new MiaoTray(
    resolveIconPath('tray.png'),
    {
      paused: service.getSettings().paused,
      petVisible: manager.isPetVisible(),
      petAppearance: service.getSettings().petAppearance,
    },
    trayActions,
  );

  registerIpcHandlers({
    trackerService: service,
    saveSettings: (settings) => saveSettingsFromUser(settings),
    resetSettings: () => saveSettingsFromUser({ ...DEFAULT_SETTINGS }, true),
    openDashboard: () => manager.openDashboard(),
    openSettings: (sender) => manager.openSettingsFromSender(sender),
    goBack: (sender) => manager.goBack(sender),
    setPetIgnoreMouseEvents: (ignore) => {
      manager.getPetWindow()?.setIgnoreMouseEvents(ignore, { forward: true });
    },
    startPetDrag: (payload) => controller.start(payload),
    endPetDrag: () => {
      controller.end();
    },
    showPetContextMenu,
  });

  powerMonitor.on('lock-screen', () => {
    service.handleTrackerEvent('lock-screen');
  });
  powerMonitor.on('unlock-screen', () => {
    service.handleTrackerEvent('unlock-screen');
  });
  powerMonitor.on('suspend', () => {
    service.handleTrackerEvent('suspend');
  });
  powerMonitor.on('resume', () => {
    service.handleTrackerEvent('resume');
  });

  applySettingsSideEffects(initialSettings);
  repository.persist();
  service.sample(Date.now());
  stopTimerLoop = startTimerLoop({
    onSample: (now) => {
      service.sample(now);
    },
    onBroadcast: (now) => {
      service.emitSnapshot(now);
    },
  });
  logger.info('main', '喵时已启动');

  if (process.argv.includes('--smoke-test')) {
    logger.info('main', '烟测模式启动成功，2 秒后自动退出');
    setTimeout(() => {
      app.quit();
    }, 2000);
  }
}

function cleanup(): void {
  if (stopTimerLoop) {
    stopTimerLoop();
    stopTimerLoop = null;
  }
  if (dragController) {
    dragController.end();
    dragController = null;
  }
  if (trackerService) {
    trackerService.flush();
    trackerService = null;
  }
  if (tray) {
    tray.destroy();
    tray = null;
  }
  if (database) {
    database.close();
    database = null;
  }
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();

if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    windowManager?.showPetWindow();
  });

  app.on('window-all-closed', () => {
    logger.info('main', '窗口已全部关闭，应用继续驻留托盘');
  });

  app.on('before-quit', () => {
    windowManager?.markQuitting();
    cleanup();
  });

  app.on('activate', () => {
    windowManager?.showPetWindow();
  });

  void app
    .whenReady()
    .then(startApplication)
    .catch((error: unknown) => {
      logger.error('main', '应用启动失败', error);
      app.quit();
    });
}
