import type { AppDatabase } from './client';

export interface Migration {
  version: number;
  name: string;
  sql: string;
  /** 结构已存在（例如列已由手工导入建立）时返回 true，迁移只补记版本号，保证幂等。 */
  isApplied?: (database: AppDatabase) => boolean;
}

/** 迁移记录表：由迁移器在执行任何迁移之前创建，DDL 统一放在本文件。 */
export const SCHEMA_MIGRATIONS_SQL =
  'CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);';

const INIT_SQL = `
CREATE TABLE IF NOT EXISTS usage_daily (
  date_key TEXT PRIMARY KEY,
  active_seconds INTEGER NOT NULL DEFAULT 0 CHECK (active_seconds >= 0),
  reminder_count INTEGER NOT NULL DEFAULT 0 CHECK (reminder_count >= 0),
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reminder_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date_key TEXT NOT NULL,
  triggered_at TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('shown', 'snoozed', 'dismissed'))
);

CREATE INDEX IF NOT EXISTS idx_reminder_log_date ON reminder_log (date_key);

CREATE TABLE IF NOT EXISTS app_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  reminder_minutes INTEGER NOT NULL DEFAULT 45 CHECK (reminder_minutes BETWEEN 10 AND 180),
  snooze_minutes INTEGER NOT NULL DEFAULT 5 CHECK (snooze_minutes BETWEEN 1 AND 60),
  idle_reset_seconds INTEGER NOT NULL DEFAULT 300 CHECK (idle_reset_seconds BETWEEN 60 AND 3600),
  launch_at_login INTEGER NOT NULL DEFAULT 0 CHECK (launch_at_login IN (0, 1)),
  always_on_top INTEGER NOT NULL DEFAULT 1 CHECK (always_on_top IN (0, 1)),
  pet_scale REAL NOT NULL DEFAULT 1 CHECK (pet_scale BETWEEN 0.5 AND 2),
  sound_enabled INTEGER NOT NULL DEFAULT 1 CHECK (sound_enabled IN (0, 1)),
  paused INTEGER NOT NULL DEFAULT 0 CHECK (paused IN (0, 1)),
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS window_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  x INTEGER,
  y INTEGER,
  updated_at TEXT NOT NULL
);
`;

const RUNTIME_STATE_AND_AUTO_LAUNCH_SQL = `
CREATE TABLE IF NOT EXISTS runtime_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  continuous_active_seconds INTEGER NOT NULL DEFAULT 0 CHECK (continuous_active_seconds >= 0),
  updated_at TEXT NOT NULL
);

INSERT OR IGNORE INTO runtime_state (id, continuous_active_seconds, updated_at)
VALUES (1, 0, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));

INSERT OR IGNORE INTO app_settings (id, launch_at_login, updated_at)
VALUES (1, 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));
UPDATE app_settings SET launch_at_login = 1 WHERE id = 1;
`;

const PET_APPEARANCE_SQL = `
ALTER TABLE app_settings
ADD COLUMN pet_appearance TEXT NOT NULL DEFAULT 'orange'
CHECK (pet_appearance IN ('orange', 'white', 'black'));
`;

function hasPetAppearanceColumn(database: AppDatabase): boolean {
  return database
    .query('PRAGMA table_info(app_settings)')
    .some((row) => row.name === 'pet_appearance');
}

export const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    name: 'init',
    sql: INIT_SQL,
  },
  {
    version: 2,
    name: 'runtime-state-and-default-auto-launch',
    sql: RUNTIME_STATE_AND_AUTO_LAUNCH_SQL,
  },
  {
    version: 3,
    name: 'pet-appearance',
    sql: PET_APPEARANCE_SQL,
    isApplied: hasPetAppearanceColumn,
  },
];
