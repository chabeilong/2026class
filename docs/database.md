# 喵时 · 数据库设计

> 最后更新：2026-12-25  
> 对应代码：`src/main/db/`、`src/shared/types.ts`、`scripts/pack-win.mjs`

## 1. 选型说明

| 方案                       | 结论     | 原因                                                                                                              |
| -------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------- |
| JSON 文件存储              | 不采用   | 查询/事务弱，周统计与历史查询需要手工聚合，不利于展示数据库设计与后续扩展                                         |
| better-sqlite3（原生模块） | 不采用   | 需要针对 Electron ABI 编译原生二进制，跨电脑/不同环境容易打不开，不符合便携交付要求                               |
| **sql.js（SQLite WASM）**  | **采用** | 标准 SQLite 能力 + 纯 WASM 无原生模块，打包时只需携带 `sql-wasm.js` 与 `sql-wasm.wasm`，任何 Windows 电脑都能运行 |

数据库文件位置（`src/main/data-path.ts`）：

```text
1. --user-data-dir=<路径>（测试/隔离覆盖，最高优先级）
2. 打包版：<MiaoTime.exe 所在目录>\data\miao-time.db（便携持久化；所在目录不可写时回退第 3 项）
3. 回退/开发模式：%APPDATA%\miao-time\miao-time.db（Electron app.getPath('userData')）
```

- 打包版首次使用便携目录时，如果旧 `%APPDATA%\miao-time\miao-time.db` 存在且便携目录没有数据库，会自动复制旧数据库到便携目录，保留已有统计。
- 之所以默认改为 exe 同级 `data` 目录：部分教室/公共环境在重启后会还原 C 盘用户目录（AppData），导致历史活跃记录丢失；把应用文件夹放在不会被还原的磁盘（如 F 盘）即可长期保留统计。
- `release/MiaoTime-win32-x64.zip` 打包时会排除 `data/`，避免把个人统计随交付包分享出去。

## 2. 表结构（schema migration version 3）

### 2.1 `schema_migrations`（迁移记录）

| 列           | 类型    | 约束        | 说明             |
| ------------ | ------- | ----------- | ---------------- |
| `version`    | INTEGER | PRIMARY KEY | 已应用迁移版本号 |
| `applied_at` | TEXT    | NOT NULL    | ISO 时间戳       |

### 2.2 `usage_daily`（每日活跃汇总，核心表）

| 列               | 类型    | 约束                         | 说明                  |
| ---------------- | ------- | ---------------------------- | --------------------- |
| `date_key`       | TEXT    | PRIMARY KEY                  | 本地日期 `YYYY-MM-DD` |
| `active_seconds` | INTEGER | NOT NULL DEFAULT 0 CHECK ≥ 0 | 当日活跃秒数          |
| `reminder_count` | INTEGER | NOT NULL DEFAULT 0 CHECK ≥ 0 | 当日休息提醒次数      |
| `updated_at`     | TEXT    | NOT NULL                     | ISO 时间戳            |

设计要点：

- 每日本地日期一行，一年 365 行，数据量小；
- 周统计直接 `WHERE date_key BETWEEN 周一 AND 周日`；
- 写入使用 `INSERT ... ON CONFLICT(date_key) DO UPDATE SET active_seconds = usage_daily.active_seconds + ?` 原子累加，跨天自动写入新 `date_key`，无需清表。

### 2.3 `reminder_log`（提醒事件流水）

| 列             | 类型    | 约束                                                | 说明                         |
| -------------- | ------- | --------------------------------------------------- | ---------------------------- |
| `id`           | INTEGER | PRIMARY KEY AUTOINCREMENT                           | 流水 ID                      |
| `date_key`     | TEXT    | NOT NULL                                            | 所属本地日期                 |
| `triggered_at` | TEXT    | NOT NULL                                            | ISO 时间戳                   |
| `action`       | TEXT    | NOT NULL CHECK IN (`shown`, `snoozed`, `dismissed`) | 提醒展示 / 稍后提醒 / 知道啦 |

索引：`idx_reminder_log_date ON reminder_log(date_key)`。用于「今日提醒次数」与后续按行为统计分析。

### 2.4 `app_settings`（设置单行表，`id = 1`）

| 列                   | 类型    | 默认值 | 约束 / 范围                                                       |
| -------------------- | ------- | ------ | ----------------------------------------------------------------- |
| `id`                 | INTEGER | 1      | PRIMARY KEY CHECK (id = 1)                                        |
| `reminder_minutes`   | INTEGER | 45     | CHECK 10–180                                                      |
| `snooze_minutes`     | INTEGER | 5      | CHECK 1–60                                                        |
| `idle_reset_seconds` | INTEGER | 300    | CHECK 60–3600                                                     |
| `launch_at_login`    | INTEGER | 1      | CHECK IN (0, 1)；迁移 v2 同步旧库默认值为 1                       |
| `always_on_top`      | INTEGER | 1      | CHECK IN (0, 1)                                                   |
| `pet_scale`          | REAL    | 1      | CHECK 0.5–2                                                       |
| `pet_appearance`     | TEXT    | orange | CHECK IN (orange, white, black)；迁移 v3 新增，对应力猫/萌猫/呆猫 |
| `sound_enabled`      | INTEGER | 1      | CHECK IN (0, 1)                                                   |
| `paused`             | INTEGER | 0      | CHECK IN (0, 1)                                                   |
| `updated_at`         | TEXT    | —      | NOT NULL ISO 时间戳                                               |

Zod Schema 位于 `src/shared/schemas.ts`，IPC 保存前先做同样范围校验，数据库 CHECK 约束作为第二道防线。

### 2.5 `window_state`（宠物窗口位置单行表，`id = 1`）

| 列           | 类型    | 说明                                                        |
| ------------ | ------- | ----------------------------------------------------------- |
| `id`         | INTEGER | PRIMARY KEY CHECK (id = 1)                                  |
| `x`          | INTEGER | 窗口左上角屏幕 X 坐标，**允许任意整数（含负数、超出主屏）** |
| `y`          | INTEGER | 窗口左上角屏幕 Y 坐标，**允许任意整数（含负数）**           |
| `updated_at` | TEXT    | NOT NULL ISO 时间戳                                         |

与「自由拖拽」约定一致：不设置坐标范围 CHECK，主进程也不做屏幕工作区钳制；只有托盘「重置宠物位置」会将其改回主显示器工作区右下角。

### 2.6 `runtime_state`（运行期状态单行表，迁移 v2 新增）

| 列                          | 类型    | 约束                         | 说明             |
| --------------------------- | ------- | ---------------------------- | ---------------- |
| `id`                        | INTEGER | PRIMARY KEY CHECK (id = 1)   | 固定一行         |
| `continuous_active_seconds` | INTEGER | NOT NULL DEFAULT 0 CHECK ≥ 0 | 当前连续活跃秒数 |
| `updated_at`                | TEXT    | NOT NULL                     | 最近 flush 时间  |

用途：退出/重启后延续连续活跃计时与下次提醒倒计时。启动时计算真实经过时间 `elapsed = (now - updated_at)/1000`，`连续活跃 = (continuous_active_seconds + elapsed) % (reminder_minutes * 60)`，即关闭期间时间照常流逝并扣减倒计时（退出时剩余 43′27″、关闭 5 分钟后重开为 38′27″）；每次 flush（每 60 秒、退出、稍后提醒/知道啦/设置保存/锁屏/休眠）写入当前值与时间戳。

## 3. 关系与数据流

```text
TimerLoop（5s 采样）
   └─ TrackerService.sample(now)
        ├─ 读取 app_settings（idle 阈值、paused、提醒间隔）
        ├─ 幂等累加 usage_daily.active_seconds
        ├─ 更新连续活跃 / 倒计时（内存）
        ├─ 达到提醒间隔 → usage_daily.reminder_count + 1，insert reminder_log('shown')
        ├─ 稍后/知道啦 → reminder_log('snoozed' | 'dismissed')
        ├─ 每 60s / 退出 flush → runtime_state 连续活跃 + 原子落盘
MiaoRepository
   ├─ ensureDefaultRows：首次启动写入 app_settings(id=1)、window_state(id=1 默认位置)、runtime_state(id=1)
   ├─ getUsageDays / getRecentUsageDays → 统计面板
   ├─ getSettings / saveSettings / resetSettings
   ├─ getRuntimeState / saveRuntimeState（重启按真实时间补扣倒计时）
   └─ getWindowPosition / saveWindowPosition（自由拖拽落库）
```

仓库方法一览（`src/main/db/repository.ts`）：`persist`、`addActiveSeconds`、`getUsageDay`、`getUsageDays`、`getRecentUsageDays`、`recordReminder`、`getReminderLog`、`getSettings`、`saveSettings`、`getWindowPosition`、`saveWindowPosition`、`getRuntimeState`、`saveRuntimeState`。所有查询参数化绑定（`?` 占位），避免 SQL 注入。

## 4. 迁移与初始化

- `src/main/db/schema.ts` 定义 `MIGRATIONS`（当前 version 1 `init` + version 2 `runtime-state-and-default-auto-launch` + version 3 `pet-appearance`），包含建表、索引与数据调整。
- version 2 内容：新建 `runtime_state` 表；补齐默认 `app_settings` 行并把旧库 `launch_at_login` 统一更新为 1（仅执行一次，用户之后仍可在设置页关闭自启）。
- version 3 内容：为 `app_settings` 增加 `pet_appearance` 列（TEXT，默认 `'orange'`，CHECK 仅允许 `orange` / `white` / `black`），旧库已有设置行保留，形象默认为力猫。
- `src/main/db/migrate.ts` 启动时用 `schema.ts` 导出的 `SCHEMA_MIGRATIONS_SQL` 确保 `schema_migrations` 表存在，读取已应用版本，逐个在事务中执行未应用迁移并写入版本记录；重复启动幂等。`CREATE ... IF NOT EXISTS` 类迁移天然幂等；`ALTER TABLE` 类迁移（如 v3 的 `pet_appearance`）通过 `isApplied` 钩子检查结构是否已存在，已存在时只补记版本号，不会因重复执行而报错。
- 如需后续结构变更（例如按应用统计），新增 version 4 迁移，不要修改已发布的 version 1/2/3 SQL。

## 5. 持久化与损坏恢复

- **原子落盘**：`AppDatabase.persist()` 使用 `database.export()` 导出字节，先写临时文件，再 `renameSync` 覆盖 `miao-time.db`，避免写一半断电导致损坏。
- **主动落盘时机**：首次初始化、每 60 秒定时 flush、拖拽结束保存位置、设置保存、退出应用 `before-quit`。
- **损坏恢复**：`openDatabase()` 启动时尝试加载；若 sql.js 报错（例如非数据库文件），将损坏文件备份为 `miao-time.db.bak`（已有 `.bak` 会覆盖），重建空数据库并返回 `recoveredFromCorruption`，主进程记录 warn 后继续启动。
- **数据目录**：打包版默认写 exe 同级 `data/`（可写时）；目录由主进程自动创建；若 exe 目录不可写则回退 userData，因此仍可灵活部署。

## 6. 扩展规划（未实现，留作后续）

1. **按应用统计**：新增 `app_usage_daily(app_id TEXT, date_key TEXT, active_seconds INTEGER, PRIMARY KEY(app_id, date_key))`，通过 migration version 4 加表，保留现有 `usage_daily` 记录整机活跃。
2. **每日目标/成就**：新增 `daily_goals`、`achievements` 表。
3. **提醒记录面板**：`reminder_log` 已具备 action 与 date_key 索引，可直接聚合展示。
4. **切换到 better-sqlite3/Postgres**：保持 `MiaoRepository` 接口不变即可替换适配层。

## 7. 数据清理与备份

- 清空统计：退出应用后删除当前实际数据文件（打包版默认 `exe同级/data/miao-time.db`，回退时 `%APPDATA%\miao-time\miao-time.db`），重新启动会重建默认表与默认设置；清空连续活跃可连同 `runtime_state.continuous_active_seconds` 清掉或删除整个数据库。
- 备份/换电脑保留统计：退出应用后复制 `miao-time.db`（打包版需连同 `data` 目录或手动复制数据库到新位置 `data/miao-time.db`）。分享给老师的 zip 默认不含 `data/`。
- 数据完全本地存储，不上传网络、不依赖云服务。
