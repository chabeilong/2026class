# 数据库设计

> 状态：**已实施**（2026-11-18）。`player`、`game_record` 已由迁移脚本创建于 `card` 库。
> 变更流程：先改本文档 → 评审 → 写迁移脚本 → 更新本文档状态为「已实施」。

## 1. 基本信息

| 项 | 值 |
|---|---|
| 数据库 | MySQL 8.x |
| 库名 | `card` |
| 字符集 | `utf8mb4` / `utf8mb4_unicode_ci` |
| 时区 | `+08:00` |
| ORM | TypeORM 1.1.x |
| 表结构管理 | 迁移脚本（`synchronize` 默认关闭） |

建库语句：

```sql
CREATE DATABASE card
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

## 2. 连接配置

`backend/.env`：

```dotenv
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=card
DB_USER=
DB_PASSWORD=
DB_SYNCHRONIZE=false
```

五项 `DB_*` 全部填写后后端才会连接数据库。

### 建表与还原

表结构由迁移脚本创建，命令必须在 `backend/` 下执行（`.env` 按 `process.cwd()` 加载）：

```bash
cd backend && npm run db:migrate     # 内含 npm run build
```

重复执行无副作用：已执行过的迁移会记录在 `migrations` 表并被跳过。
换机器 / 重装环境后，建好空库再跑一次该命令即可还原出完全一致的表结构。
若需要连数据一起还原，用 `db/backup/` 下的 dump 文件：

```bash
mysql -h127.0.0.1 -P3306 -u <账号> -p card < /mnt/f/21QianYuanYuan/db/backup/card-<时间戳>-full.sql
```

## 3. 表结构

### 3.1 `player` — 玩家

| 字段 | 类型 | 约束 | 说明 |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | PK, AUTO_INCREMENT | 主键 |
| `nickname` | VARCHAR(32) | NOT NULL, UNIQUE | 昵称 |
| `created_at` | DATETIME | NOT NULL, DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| `updated_at` | DATETIME | NOT NULL, DEFAULT CURRENT_TIMESTAMP ON UPDATE | 更新时间 |

> 首期为单机单人模式，`player` 表在引入登录前先只存「本机玩家」占位记录。

### 3.2 `game_record` — 对局记录

| 字段 | 类型 | 约束 | 说明 |
|---|---|---|---|
| `id` | BIGINT UNSIGNED | PK, AUTO_INCREMENT | 主键 |
| `player_id` | BIGINT UNSIGNED | NOT NULL, FK → `player.id` | 玩家 |
| `game_id` | VARCHAR(32) | NOT NULL | `blackjack` / `running-fast` |
| `result` | ENUM | NOT NULL | `win` / `lose` / `draw` / `aborted` |
| `detail` | JSON | NULL | 结束局面快照，用于复盘 |
| `duration_ms` | INT UNSIGNED | NULL | 对局耗时 |
| `created_at` | DATETIME | NOT NULL, DEFAULT CURRENT_TIMESTAMP | 对局时间 |

索引：

- `idx_game_record_player_game_time (player_id, game_id, created_at)`
- `idx_game_record_created_at (created_at)`

### 3.3 `player_stat` — 战绩汇总（可选，视查询性能再决定是否引入）

| 字段 | 类型 | 约束 |
|---|---|---|
| `player_id` | BIGINT UNSIGNED | PK |
| `game_id` | VARCHAR(32) | PK |
| `wins` | INT UNSIGNED | NOT NULL DEFAULT 0 |
| `losses` | INT UNSIGNED | NOT NULL DEFAULT 0 |
| `draws` | INT UNSIGNED | NOT NULL DEFAULT 0 |

> 数据量小时可直接对 `game_record` 做聚合查询；此表仅在聚合性能不足时引入。

## 4. 约定

1. 时间统一存 `DATETIME`，由应用层写入，不使用数据库默认时区转换。
2. 枚举值以字符串存储，避免数字魔法值。
3. 表名、字段名统一 `snake_case`；TypeORM 实体属性用 `camelCase` 并显式指定列名。
4. 不使用外键级联删除，删除操作必须显式处理。
5. `synchronize: true` 仅允许本地临时调试，提交前必须确认 `DB_SYNCHRONIZE=false`。

## 5. 待确认

- [x] 是否需要玩家登录 / 多玩家体系 —— **已定**：首期不做登录。`player` 仅保存一条「本机玩家」占位记录（由迁移脚本写入），引入账号体系时再扩字段。
- [x] 对局过程是否需要逐步回放 —— **已定**：不需要。`detail` 只存结束局面快照，不做逐步回放。
- [x] 对局进行中状态存放位置 —— **已定**：服务端内存 Map，不落库、不引入 Redis。代价是重启后端进行中的牌局丢失、不支持刷新续玩。
- [ ] `game_record` 的保留策略（是否需要归档表）—— 数据量小时无需处理，延后决定。
