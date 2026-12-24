import type { PetState, ReminderControllerState, Settings } from './types';

export interface ReminderTickInput {
  now: number;
  activeDeltaSeconds: number;
  idleSeconds: number;
  resetContinuous: boolean;
  isActive: boolean;
  settings: Pick<Settings, 'reminderMinutes' | 'snoozeMinutes' | 'idleResetSeconds' | 'paused'>;
}

export interface ReminderTickResult {
  state: ReminderControllerState;
  shouldTrigger: boolean;
  nextReminderInSeconds: number;
}

export function createReminderState(): ReminderControllerState {
  return {
    continuousActiveSeconds: 0,
    snoozeUntilMs: null,
  };
}

function computeNextReminderInSeconds(
  now: number,
  continuousActiveSeconds: number,
  snoozeUntilMs: number | null,
  reminderSeconds: number,
  paused: boolean,
): number {
  if (paused) {
    return 0;
  }
  if (snoozeUntilMs !== null) {
    const remainingMs = snoozeUntilMs - now;
    return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0;
  }
  return Math.max(0, reminderSeconds - continuousActiveSeconds);
}

export function getNextReminderInSeconds(
  state: ReminderControllerState,
  now: number,
  settings: Pick<Settings, 'reminderMinutes' | 'paused'>,
): number {
  return computeNextReminderInSeconds(
    now,
    state.continuousActiveSeconds,
    state.snoozeUntilMs,
    settings.reminderMinutes * 60,
    settings.paused,
  );
}

export function tickReminder(
  state: ReminderControllerState,
  input: ReminderTickInput,
): ReminderTickResult {
  const reminderSeconds = input.settings.reminderMinutes * 60;
  if (input.settings.paused) {
    return {
      state: {
        continuousActiveSeconds: state.continuousActiveSeconds,
        snoozeUntilMs: state.snoozeUntilMs,
      },
      shouldTrigger: false,
      nextReminderInSeconds: 0,
    };
  }
  const shouldReset = input.resetContinuous || input.idleSeconds >= input.settings.idleResetSeconds;

  let continuousActiveSeconds = state.continuousActiveSeconds;
  let snoozeUntilMs = state.snoozeUntilMs;

  if (shouldReset) {
    continuousActiveSeconds = 0;
    snoozeUntilMs = null;
  } else {
    const safeDelta = Number.isFinite(input.activeDeltaSeconds)
      ? Math.max(0, Math.floor(input.activeDeltaSeconds))
      : 0;
    continuousActiveSeconds += safeDelta;
  }

  const snoozeDue = snoozeUntilMs !== null && input.now >= snoozeUntilMs;
  const intervalDue = continuousActiveSeconds >= reminderSeconds;
  let shouldTrigger = false;

  if (!shouldReset && input.isActive && (snoozeDue || intervalDue)) {
    shouldTrigger = true;
    continuousActiveSeconds = 0;
    snoozeUntilMs = null;
  }

  const nextReminderInSeconds = computeNextReminderInSeconds(
    input.now,
    continuousActiveSeconds,
    snoozeUntilMs,
    reminderSeconds,
    input.settings.paused,
  );

  return {
    state: {
      continuousActiveSeconds,
      snoozeUntilMs,
    },
    shouldTrigger,
    nextReminderInSeconds,
  };
}

export function snoozeReminder(
  state: ReminderControllerState,
  snoozeMinutes: number,
  now: number,
): ReminderControllerState {
  const safeMinutes = Number.isFinite(snoozeMinutes) ? Math.max(0, Math.floor(snoozeMinutes)) : 0;
  return {
    ...state,
    snoozeUntilMs: now + safeMinutes * 60 * 1000,
  };
}

export function dismissReminder(state: ReminderControllerState): ReminderControllerState {
  return {
    ...state,
    continuousActiveSeconds: 0,
    snoozeUntilMs: null,
  };
}

export function derivePetState(
  continuousActiveSeconds: number,
  reminderMinutes: number,
  isReminding: boolean,
): PetState {
  if (isReminding) {
    return 'reminding';
  }
  const reminderSeconds = reminderMinutes * 60;
  if (reminderSeconds > 0 && continuousActiveSeconds >= reminderSeconds * 0.75) {
    return 'sleepy';
  }
  return 'idle';
}
