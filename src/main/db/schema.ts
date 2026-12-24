export interface Migration {
  version: number;
  name: string;
  sql: string;
}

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
];
