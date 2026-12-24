import {
  DEFAULT_SETTINGS,
  REMINDER_BUBBLE_TIMEOUT_MS,
  REMINDER_TITLE,
  SAVE_INTERVAL_MS,
} from '../../shared/constants';
import {
  derivePetState,
  dismissReminder,
  getNextReminderInSeconds,
  snoozeReminder,
  tickReminder,
} from '../../shared/reminder-core';
import { buildHistoryDays, getDateKey, getWeekRange, getWeekSummary } from '../../shared/stats';
import {
  applyTrackerEvent,
  createTrackerState,
  tickTracker,
  type TrackerCoreState,
  type TrackerEvent,
} from '../../shared/tracker-core';
import type {
  HistoryDay,
  ReminderControllerState,
  Settings,
  TrackerSnapshot,
} from '../../shared/types';
import type { MiaoRepository } from '../db/repository';

export interface PowerMonitorAdapter {
  getIdleTimeSeconds: () => number;
}

export interface NotifierAdapter {
  notifyReminder: (title: string, body: string) => void;
}

export interface TrackerBroadcaster {
  broadcastSnapshot: (snapshot: TrackerSnapshot) => void;
  broadcastSettings: (settings: Settings) => void;
}

export interface TrackerServiceDependencies {
  repository: MiaoRepository;
  power: PowerMonitorAdapter;
  notifier: NotifierAdapter;
  broadcaster: TrackerBroadcaster;
  clock?: () => number;
}

export interface SaveSettingsOptions {
  keepContinuousOnResume?: boolean;
}

export class TrackerService {
  private readonly repository: MiaoRepository;
  private readonly power: PowerMonitorAdapter;
  private readonly notifier: NotifierAdapter;
  private readonly broadcaster: TrackerBroadcaster;
  private readonly clock: () => number;
  private settings: Settings;
  private trackerState: TrackerCoreState;
  private reminderState: ReminderControllerState;
  private isReminding = false;
  private remindingSinceMs: number | null = null;
  private lastPersistAtMs: number;

  constructor(dependencies: TrackerServiceDependencies) {
    this.repository = dependencies.repository;
    this.power = dependencies.power;
    this.notifier = dependencies.notifier;
    this.broadcaster = dependencies.broadcaster;
    this.clock = dependencies.clock ?? Date.now;
    this.settings = this.repository.getSettings();
    const now = this.clock();
    const todayUsage = this.repository.getUsageDay(getDateKey(now));
    this.trackerState = createTrackerState(now, todayUsage?.activeSeconds ?? 0);
    const runtimeState = this.repository.getRuntimeState();
    let restoredContinuous = 0;
    if (runtimeState) {
      if (this.settings.paused) {
        restoredContinuous = Math.max(0, Math.floor(runtimeState.continuousActiveSeconds));
      } else {
        const savedAtMs = Date.parse(runtimeState.updatedAt);
        if (Number.isFinite(savedAtMs)) {
          const closedElapsedSeconds = Math.max(0, (now - savedAtMs) / 1000);
          let totalContinuous =
            Math.max(0, runtimeState.continuousActiveSeconds) + closedElapsedSeconds;
          const reminderSeconds = this.settings.reminderMinutes * 60;
          if (reminderSeconds > 0) {
            totalContinuous %= reminderSeconds;
          }
          restoredContinuous = Math.floor(totalContinuous);
        }
      }
    }
    this.reminderState = { continuousActiveSeconds: restoredContinuous, snoozeUntilMs: null };
    this.lastPersistAtMs = now;
  }

  getSettings(): Settings {
    return { ...this.settings };
  }

  getSnapshot(now = this.clock()): TrackerSnapshot {
    const todayKey = getDateKey(now);
    const weekRange = getWeekRange(now);
    const weekUsageDays = this.repository.getUsageDays(weekRange.startKey, weekRange.endKey);
    const usageByDate: Record<string, number> = {};
    for (const day of weekUsageDays) {
      usageByDate[day.dateKey] = day.activeSeconds;
    }
    const { weekDays, weekActiveSeconds } = getWeekSummary(usageByDate, now);
    const todayUsage = this.repository.getUsageDay(todayKey);
    const todayActiveSeconds =
      this.trackerState.dateKey === todayKey ? this.trackerState.activeSecondsToday : 0;
    const petState = derivePetState(
      this.reminderState.continuousActiveSeconds,
      this.settings.reminderMinutes,
      this.isReminding,
    );
    return {
      todayActiveSeconds,
      weekActiveSeconds,
      weekDays,
      continuousActiveSeconds: this.reminderState.continuousActiveSeconds,
      todayReminderCount: todayUsage?.reminderCount ?? 0,
      paused: this.settings.paused,
      nextReminderInSeconds: getNextReminderInSeconds(this.reminderState, now, this.settings),
      petState,
    };
  }

  emitSnapshot(now = this.clock()): TrackerSnapshot {
    const snapshot = this.getSnapshot(now);
    this.broadcaster.broadcastSnapshot(snapshot);
    return snapshot;
  }

  sample(now = this.clock()): TrackerSnapshot {
    const idleSeconds = Math.max(0, Math.floor(this.power.getIdleTimeSeconds()));
    const trackerResult = tickTracker(this.trackerState, {
      now,
      idleSeconds,
      idleResetSeconds: this.settings.idleResetSeconds,
      paused: this.settings.paused,
    });
    this.trackerState = trackerResult.state;

    if (trackerResult.activeDeltaSeconds > 0) {
      this.repository.addActiveSeconds(
        trackerResult.state.dateKey,
        trackerResult.activeDeltaSeconds,
        new Date(now).toISOString(),
      );
    }

    const reminderResult = tickReminder(this.reminderState, {
      now,
      activeDeltaSeconds: trackerResult.activeDeltaSeconds,
      idleSeconds,
      resetContinuous: trackerResult.resetContinuous,
      isActive: trackerResult.isActive,
      settings: this.settings,
    });
    this.reminderState = reminderResult.state;

    if (reminderResult.shouldTrigger) {
      this.handleReminderTriggered(now, trackerResult.state.dateKey);
    }

    if (
      this.isReminding &&
      this.remindingSinceMs !== null &&
      now - this.remindingSinceMs >= REMINDER_BUBBLE_TIMEOUT_MS
    ) {
      this.reminderState = {
        continuousActiveSeconds: 0,
        snoozeUntilMs: null,
      };
      this.isReminding = false;
      this.remindingSinceMs = null;
      this.repository.recordReminder(getDateKey(now), 'dismissed', new Date(now).toISOString());
    }

    if (now - this.lastPersistAtMs >= SAVE_INTERVAL_MS) {
      this.flush(now);
    }

    return this.emitSnapshot(now);
  }

  handleTrackerEvent(event: TrackerEvent, now = this.clock()): TrackerSnapshot {
    this.trackerState = applyTrackerEvent(this.trackerState, event);
    if (event === 'lock-screen' || event === 'suspend') {
      this.reminderState = {
        continuousActiveSeconds: 0,
        snoozeUntilMs: null,
      };
      this.flush(now);
    }
    return this.emitSnapshot(now);
  }

  handleSnooze(now = this.clock()): TrackerSnapshot {
    if (!this.isReminding) {
      return this.getSnapshot(now);
    }
    this.reminderState = snoozeReminder(this.reminderState, this.settings.snoozeMinutes, now);
    this.isReminding = false;
    this.remindingSinceMs = null;
    this.repository.recordReminder(getDateKey(now), 'snoozed', new Date(now).toISOString());
    this.flush(now);
    return this.emitSnapshot(now);
  }

  handleDismiss(now = this.clock()): TrackerSnapshot {
    if (!this.isReminding) {
      return this.getSnapshot(now);
    }
    this.reminderState = dismissReminder(this.reminderState);
    this.isReminding = false;
    this.remindingSinceMs = null;
    this.repository.recordReminder(getDateKey(now), 'dismissed', new Date(now).toISOString());
    this.flush(now);
    return this.emitSnapshot(now);
  }

  saveSettings(next: Settings, now = this.clock(), options: SaveSettingsOptions = {}): Settings {
    const wasPaused = this.settings.paused;
    const saved = this.repository.saveSettings(next, new Date(now).toISOString());
    this.settings = saved;
    if (saved.paused) {
      this.isReminding = false;
      this.remindingSinceMs = null;
    } else if (wasPaused) {
      this.trackerState = { ...this.trackerState, lastTickAt: now };
      if (!options.keepContinuousOnResume) {
        this.reminderState = {
          continuousActiveSeconds: 0,
          snoozeUntilMs: null,
        };
      }
    }
    this.flush(now);
    this.broadcaster.broadcastSettings(saved);
    this.emitSnapshot(now);
    return saved;
  }

  resetSettings(now = this.clock(), options: SaveSettingsOptions = {}): Settings {
    return this.saveSettings({ ...DEFAULT_SETTINGS }, now, options);
  }

  getHistory(now = this.clock()): HistoryDay[] {
    const todayKey = getDateKey(now);
    const recentDays = this.repository.getRecentUsageDays(todayKey, 7);
    return buildHistoryDays(recentDays, now, 7);
  }

  flush(now = this.clock()): void {
    this.repository.saveRuntimeState(
      this.reminderState.continuousActiveSeconds,
      new Date(now).toISOString(),
    );
    this.repository.persist();
    this.lastPersistAtMs = now;
  }

  private handleReminderTriggered(now: number, dateKey: string): void {
    this.isReminding = true;
    this.remindingSinceMs = now;
    this.repository.recordReminder(dateKey, 'shown', new Date(now).toISOString());
    const body = `已经连续活跃 ${this.settings.reminderMinutes} 分钟啦，起来活动一下，喝口水吧～`;
    this.notifier.notifyReminder(REMINDER_TITLE, body);
  }
}
