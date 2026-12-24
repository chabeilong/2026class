import { DEFAULT_SETTINGS } from '../../shared/constants';
import { parseSettings, parseWindowPosition, reminderActionSchema } from '../../shared/schemas';
import type {
  PetAppearance,
  ReminderAction,
  RuntimeState,
  Settings,
  UsageDay,
  WindowPosition,
} from '../../shared/types';
import type { AppDatabase, DbRow } from './client';

function toNumber(value: DbRow[string], fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

function toText(value: DbRow[string], fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function toPetAppearance(value: DbRow[string]): PetAppearance {
  return value === 'white' || value === 'black' || value === 'orange'
    ? value
    : DEFAULT_SETTINGS.petAppearance;
}

function mapUsageRow(row: DbRow): UsageDay {
  return {
    dateKey: toText(row.date_key),
    activeSeconds: toNumber(row.active_seconds),
    reminderCount: toNumber(row.reminder_count),
    updatedAt: toText(row.updated_at),
  };
}

const USAGE_COLUMNS = 'date_key, active_seconds, reminder_count, updated_at';

const SETTINGS_SAVE_SQL = `
INSERT INTO app_settings (
  id, reminder_minutes, snooze_minutes, idle_reset_seconds, launch_at_login,
  always_on_top, pet_scale, pet_appearance, sound_enabled, paused, updated_at
) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
ON CONFLICT(id) DO UPDATE SET
  reminder_minutes = excluded.reminder_minutes,
  snooze_minutes = excluded.snooze_minutes,
  idle_reset_seconds = excluded.idle_reset_seconds,
  launch_at_login = excluded.launch_at_login,
  always_on_top = excluded.always_on_top,
  pet_scale = excluded.pet_scale,
  pet_appearance = excluded.pet_appearance,
  sound_enabled = excluded.sound_enabled,
  paused = excluded.paused,
  updated_at = excluded.updated_at
`;

export class MiaoRepository {
  private readonly database: AppDatabase;

  constructor(database: AppDatabase) {
    this.database = database;
    this.ensureDefaultRows();
  }

  ensureDefaultRows(nowIso = new Date().toISOString()): void {
    this.database.run('INSERT OR IGNORE INTO app_settings (id, updated_at) VALUES (1, ?)', [
      nowIso,
    ]);
    this.database.run('INSERT OR IGNORE INTO window_state (id, updated_at) VALUES (1, ?)', [
      nowIso,
    ]);
    this.database.run(
      'INSERT OR IGNORE INTO runtime_state (id, continuous_active_seconds, updated_at) VALUES (1, 0, ?)',
      [nowIso],
    );
  }

  persist(): void {
    this.database.persist();
  }

  addActiveSeconds(dateKey: string, seconds: number, nowIso = new Date().toISOString()): void {
    if (!Number.isFinite(seconds)) {
      return;
    }
    const amount = Math.floor(seconds);
    if (amount <= 0) {
      return;
    }
    this.database.run(
      `INSERT INTO usage_daily (date_key, active_seconds, reminder_count, updated_at)
       VALUES (?, ?, 0, ?)
       ON CONFLICT(date_key) DO UPDATE SET
         active_seconds = active_seconds + excluded.active_seconds,
         updated_at = excluded.updated_at`,
      [dateKey, amount, nowIso],
    );
  }

  getUsageDay(dateKey: string): UsageDay | null {
    const rows = this.database.query(
      `SELECT ${USAGE_COLUMNS} FROM usage_daily WHERE date_key = ?`,
      [dateKey],
    );
    const row = rows[0];
    return row ? mapUsageRow(row) : null;
  }

  getUsageDays(startKey: string, endKey: string): UsageDay[] {
    const rows = this.database.query(
      `SELECT ${USAGE_COLUMNS} FROM usage_daily
       WHERE date_key BETWEEN ? AND ? ORDER BY date_key ASC`,
      [startKey, endKey],
    );
    return rows.map(mapUsageRow);
  }

  getRecentUsageDays(endKey: string, limit = 7): UsageDay[] {
    const rows = this.database.query(
      `SELECT ${USAGE_COLUMNS} FROM usage_daily
       WHERE date_key <= ? ORDER BY date_key DESC LIMIT ?`,
      [endKey, limit],
    );
    return rows.map(mapUsageRow);
  }

  recordReminder(dateKey: string, action: ReminderAction, triggeredAt: string): void {
    const validAction = reminderActionSchema.parse(action);
    this.database.transaction(() => {
      if (validAction === 'shown') {
        this.database.run(
          `INSERT INTO usage_daily (date_key, active_seconds, reminder_count, updated_at)
           VALUES (?, 0, 1, ?)
           ON CONFLICT(date_key) DO UPDATE SET
             reminder_count = reminder_count + 1,
             updated_at = excluded.updated_at`,
          [dateKey, triggeredAt],
        );
      }
      this.database.run(
        'INSERT INTO reminder_log (date_key, triggered_at, action) VALUES (?, ?, ?)',
        [dateKey, triggeredAt, validAction],
      );
    });
  }

  getReminderLog(dateKey: string): Array<{ action: ReminderAction; triggeredAt: string }> {
    const rows = this.database.query(
      'SELECT action, triggered_at FROM reminder_log WHERE date_key = ? ORDER BY id ASC',
      [dateKey],
    );
    return rows.map((row) => ({
      action: reminderActionSchema.parse(toText(row.action, 'shown')),
      triggeredAt: toText(row.triggered_at),
    }));
  }

  getSettings(): Settings {
    const row = this.database.query('SELECT * FROM app_settings WHERE id = 1')[0];
    if (!row) {
      return { ...DEFAULT_SETTINGS };
    }
    return {
      reminderMinutes: toNumber(row.reminder_minutes, DEFAULT_SETTINGS.reminderMinutes),
      snoozeMinutes: toNumber(row.snooze_minutes, DEFAULT_SETTINGS.snoozeMinutes),
      idleResetSeconds: toNumber(row.idle_reset_seconds, DEFAULT_SETTINGS.idleResetSeconds),
      launchAtLogin: toNumber(row.launch_at_login) === 1,
      alwaysOnTop: toNumber(row.always_on_top, 1) === 1,
      petScale: toNumber(row.pet_scale, DEFAULT_SETTINGS.petScale),
      petAppearance: toPetAppearance(row.pet_appearance),
      soundEnabled: toNumber(row.sound_enabled, 1) === 1,
      paused: toNumber(row.paused) === 1,
    };
  }

  saveSettings(settings: Settings, nowIso = new Date().toISOString()): Settings {
    const validated = parseSettings(settings);
    this.database.run(SETTINGS_SAVE_SQL, [
      validated.reminderMinutes,
      validated.snoozeMinutes,
      validated.idleResetSeconds,
      validated.launchAtLogin ? 1 : 0,
      validated.alwaysOnTop ? 1 : 0,
      validated.petScale,
      validated.petAppearance,
      validated.soundEnabled ? 1 : 0,
      validated.paused ? 1 : 0,
      nowIso,
    ]);
    return validated;
  }

  getWindowPosition(): WindowPosition | null {
    const row = this.database.query('SELECT x, y FROM window_state WHERE id = 1')[0];
    if (!row) {
      return null;
    }
    const { x, y } = row;
    if (typeof x !== 'number' || typeof y !== 'number') {
      return null;
    }
    return { x, y };
  }

  saveWindowPosition(position: WindowPosition, nowIso = new Date().toISOString()): WindowPosition {
    const validated = parseWindowPosition(position);
    this.database.run(
      `INSERT INTO window_state (id, x, y, updated_at)
       VALUES (1, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         x = excluded.x, y = excluded.y, updated_at = excluded.updated_at`,
      [validated.x, validated.y, nowIso],
    );
    return validated;
  }

  getRuntimeState(): RuntimeState | null {
    const row = this.database.query(
      'SELECT continuous_active_seconds, updated_at FROM runtime_state WHERE id = 1',
    )[0];
    if (!row) {
      return null;
    }
    return {
      continuousActiveSeconds: toNumber(row.continuous_active_seconds),
      updatedAt: toText(row.updated_at),
    };
  }

  saveRuntimeState(
    continuousActiveSeconds: number,
    nowIso = new Date().toISOString(),
  ): RuntimeState {
    const safeSeconds = Number.isFinite(continuousActiveSeconds)
      ? Math.max(0, Math.floor(continuousActiveSeconds))
      : 0;
    this.database.run(
      `INSERT INTO runtime_state (id, continuous_active_seconds, updated_at)
       VALUES (1, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         continuous_active_seconds = excluded.continuous_active_seconds,
         updated_at = excluded.updated_at`,
      [safeSeconds, nowIso],
    );
    return { continuousActiveSeconds: safeSeconds, updatedAt: nowIso };
  }
}
