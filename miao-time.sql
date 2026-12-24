-- 喵时（MiaoTime）数据库导出
-- 数据库引擎：SQLite（应用运行时使用 sql.js WASM；打包版默认位于 exe 同级 data\miao-time.db，目录不可写时回退 %APPDATA%\miao-time\miao-time.db）
-- 内容：建表语句（6 张表 + 1 个索引）+ 虚构的演示数据（对应迁移版本 3）
-- 还原方式：在空的 SQLite 数据库中执行本文件（DB Browser for SQLite 或 sqlite3 demo.db < miao-time.sql）。
--          应用首次启动时也会通过 src/main/db/migrate.ts 幂等创建这些表与默认行。
-- 编码：UTF-8

PRAGMA foreign_keys = OFF;

BEGIN TRANSACTION;

-- 1. 迁移记录：应用启动时创建并写入已执行的迁移版本
CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY,
  applied_at TEXT NOT NULL
);

-- 2. 每日活跃汇总
CREATE TABLE IF NOT EXISTS usage_daily (
  date_key TEXT PRIMARY KEY,
  active_seconds INTEGER NOT NULL DEFAULT 0 CHECK (active_seconds >= 0),
  reminder_count INTEGER NOT NULL DEFAULT 0 CHECK (reminder_count >= 0),
  updated_at TEXT NOT NULL
);

-- 3. 提醒事件流水（shown 展示 / snoozed 稍后提醒 / dismissed 知道啦）
CREATE TABLE IF NOT EXISTS reminder_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date_key TEXT NOT NULL,
  triggered_at TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('shown', 'snoozed', 'dismissed'))
);

CREATE INDEX IF NOT EXISTS idx_reminder_log_date ON reminder_log (date_key);

-- 4. 设置单行表（id 固定为 1）
CREATE TABLE IF NOT EXISTS app_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  reminder_minutes INTEGER NOT NULL DEFAULT 45 CHECK (reminder_minutes BETWEEN 10 AND 180),
  snooze_minutes INTEGER NOT NULL DEFAULT 5 CHECK (snooze_minutes BETWEEN 1 AND 60),
  idle_reset_seconds INTEGER NOT NULL DEFAULT 300 CHECK (idle_reset_seconds BETWEEN 60 AND 3600),
  launch_at_login INTEGER NOT NULL DEFAULT 1 CHECK (launch_at_login IN (0, 1)),
  always_on_top INTEGER NOT NULL DEFAULT 1 CHECK (always_on_top IN (0, 1)),
  pet_scale REAL NOT NULL DEFAULT 1 CHECK (pet_scale BETWEEN 0.5 AND 2),
  pet_appearance TEXT NOT NULL DEFAULT 'orange' CHECK (pet_appearance IN ('orange', 'white', 'black')),
  sound_enabled INTEGER NOT NULL DEFAULT 1 CHECK (sound_enabled IN (0, 1)),
  paused INTEGER NOT NULL DEFAULT 0 CHECK (paused IN (0, 1)),
  updated_at TEXT NOT NULL
);

-- 5. 宠物窗口位置单行表（坐标允许任意整数，含负数）
CREATE TABLE IF NOT EXISTS window_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  x INTEGER,
  y INTEGER,
  updated_at TEXT NOT NULL
);

-- 6. 运行期状态单行表（迁移 v2 新增）：保存当前连续活跃秒数与时间戳；重启时按真实流逝时间补扣倒计时
CREATE TABLE IF NOT EXISTS runtime_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  continuous_active_seconds INTEGER NOT NULL DEFAULT 0 CHECK (continuous_active_seconds >= 0),
  updated_at TEXT NOT NULL
);

-- ============================================================
-- 演示数据（日期为 2026-12-17 ~ 2026-12-23，均为虚构示例）
-- ============================================================

INSERT INTO schema_migrations (version, applied_at) VALUES
  (1, '2026-12-17T08:00:00.000Z'),
  (2, '2026-12-24T08:00:00.000Z'),
  (3, '2026-12-24T20:30:00.000Z');

INSERT INTO app_settings (
  id, reminder_minutes, snooze_minutes, idle_reset_seconds,
  launch_at_login, always_on_top, pet_scale, pet_appearance, sound_enabled, paused, updated_at
) VALUES (
  1, 45, 5, 300,
  1, 1, 1, 'orange', 1, 0, '2026-12-23T12:00:00.000Z'
);

INSERT INTO window_state (id, x, y, updated_at) VALUES
  (1, 1520, 860, '2026-12-23T12:00:00.000Z');

INSERT INTO runtime_state (id, continuous_active_seconds, updated_at) VALUES
  (1, 180, '2026-12-23T12:00:00.000Z');

INSERT INTO usage_daily (date_key, active_seconds, reminder_count, updated_at) VALUES
  ('2026-12-17', 18540, 2, '2026-12-17T22:10:00.000Z'),
  ('2026-12-18', 22320, 3, '2026-12-18T22:05:00.000Z'),
  ('2026-12-19', 9680, 1, '2026-12-19T18:30:00.000Z'),
  ('2026-12-20', 6120, 0, '2026-12-20T16:45:00.000Z'),
  ('2026-12-21', 25140, 3, '2026-12-21T22:20:00.000Z'),
  ('2026-12-22', 20700, 3, '2026-12-22T22:15:00.000Z'),
  ('2026-12-23', 14400, 2, '2026-12-23T12:00:00.000Z');

INSERT INTO reminder_log (date_key, triggered_at, action) VALUES
  ('2026-12-17', '2026-12-17T10:30:00.000Z', 'shown'),
  ('2026-12-17', '2026-12-17T10:35:00.000Z', 'snoozed'),
  ('2026-12-17', '2026-12-17T10:40:00.000Z', 'shown'),
  ('2026-12-17', '2026-12-17T10:41:00.000Z', 'dismissed'),
  ('2026-12-18', '2026-12-18T09:45:00.000Z', 'shown'),
  ('2026-12-18', '2026-12-18T09:50:00.000Z', 'snoozed'),
  ('2026-12-18', '2026-12-18T09:55:00.000Z', 'shown'),
  ('2026-12-18', '2026-12-18T09:56:00.000Z', 'dismissed'),
  ('2026-12-18', '2026-12-18T14:20:00.000Z', 'shown'),
  ('2026-12-18', '2026-12-18T14:25:00.000Z', 'dismissed'),
  ('2026-12-19', '2026-12-19T11:00:00.000Z', 'shown'),
  ('2026-12-19', '2026-12-19T11:04:00.000Z', 'dismissed'),
  ('2026-12-21', '2026-12-21T10:30:00.000Z', 'shown'),
  ('2026-12-21', '2026-12-21T10:35:00.000Z', 'snoozed'),
  ('2026-12-21', '2026-12-21T10:40:00.000Z', 'shown'),
  ('2026-12-21', '2026-12-21T10:41:00.000Z', 'dismissed'),
  ('2026-12-21', '2026-12-21T15:00:00.000Z', 'shown'),
  ('2026-12-21', '2026-12-21T15:05:00.000Z', 'dismissed'),
  ('2026-12-22', '2026-12-22T09:20:00.000Z', 'shown'),
  ('2026-12-22', '2026-12-22T09:23:00.000Z', 'dismissed'),
  ('2026-12-22', '2026-12-22T15:10:00.000Z', 'shown'),
  ('2026-12-22', '2026-12-22T15:15:00.000Z', 'snoozed'),
  ('2026-12-22', '2026-12-22T15:20:00.000Z', 'shown'),
  ('2026-12-22', '2026-12-22T15:21:00.000Z', 'dismissed'),
  ('2026-12-23', '2026-12-23T10:15:00.000Z', 'shown'),
  ('2026-12-23', '2026-12-23T10:20:00.000Z', 'snoozed'),
  ('2026-12-23', '2026-12-23T10:25:00.000Z', 'shown'),
  ('2026-12-23', '2026-12-23T10:26:00.000Z', 'dismissed');

COMMIT;
