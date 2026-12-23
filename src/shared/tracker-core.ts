import { DEFAULT_IDLE_THRESHOLD_SECONDS, MAX_DELTA_MS } from './constants';
import { getDateKey } from './stats';

export interface TrackerCoreState {
  dateKey: string;
  activeSecondsToday: number;
  lastTickAt: number | null;
  locked: boolean;
  suspended: boolean;
}

export interface TrackerTickInput {
  now: number;
  idleSeconds: number;
  idleThresholdSeconds?: number;
  idleResetSeconds: number;
  paused: boolean;
}

export interface TrackerTickResult {
  state: TrackerCoreState;
  activeDeltaSeconds: number;
  dateChanged: boolean;
  idleReset: boolean;
  isActive: boolean;
  resetContinuous: boolean;
}

export type TrackerEvent = 'lock-screen' | 'unlock-screen' | 'suspend' | 'resume';

export function createTrackerState(now: number, initialActiveSeconds = 0): TrackerCoreState {
  const safeInitial = Number.isFinite(initialActiveSeconds)
    ? Math.max(0, Math.floor(initialActiveSeconds))
    : 0;
  return {
    dateKey: getDateKey(now),
    activeSecondsToday: safeInitial,
    lastTickAt: null,
    locked: false,
    suspended: false,
  };
}

export function applyTrackerEvent(state: TrackerCoreState, event: TrackerEvent): TrackerCoreState {
  switch (event) {
    case 'lock-screen':
      return { ...state, locked: true, lastTickAt: null };
    case 'unlock-screen':
      return { ...state, locked: false, lastTickAt: null };
    case 'suspend':
      return { ...state, suspended: true, lastTickAt: null };
    case 'resume':
      return { ...state, suspended: false, lastTickAt: null };
    default:
      return state;
  }
}

export function tickTracker(state: TrackerCoreState, input: TrackerTickInput): TrackerTickResult {
  const nextDateKey = getDateKey(input.now);
  const dateChanged = nextDateKey !== state.dateKey;
  const idleThreshold = input.idleThresholdSeconds ?? DEFAULT_IDLE_THRESHOLD_SECONDS;
  const idleCold = input.idleSeconds >= input.idleResetSeconds;
  const inactiveBySystem = input.paused || state.locked || state.suspended;
  const isActive = !inactiveBySystem && !idleCold && input.idleSeconds < idleThreshold;

  const rawDeltaMs = state.lastTickAt === null ? 0 : input.now - state.lastTickAt;
  const deltaMs = Number.isFinite(rawDeltaMs) ? Math.min(Math.max(rawDeltaMs, 0), MAX_DELTA_MS) : 0;
  const activeDeltaSeconds = isActive ? Math.floor(deltaMs / 1000) : 0;
  const baseActiveSeconds = dateChanged ? 0 : state.activeSecondsToday;

  const nextState: TrackerCoreState = {
    ...state,
    dateKey: nextDateKey,
    activeSecondsToday: baseActiveSeconds + activeDeltaSeconds,
    lastTickAt: input.now,
  };

  return {
    state: nextState,
    activeDeltaSeconds,
    dateChanged,
    idleReset: idleCold,
    isActive,
    resetContinuous: inactiveBySystem || idleCold,
  };
}
