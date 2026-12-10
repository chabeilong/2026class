# 架构与模块说明

## 1. 总体结构

```text
浏览器 (React SPA)
    │  fetch /api/*
    ▼
Vite Dev Server (代理 /api → :3000)
    │
    ▼
NestJS (:3000, 全局前缀 /api)
    ├── common/health         健康检查
    ├── common/game-catalog   游戏目录（大厅数据源）
    ├── common/contracts      对外 API 契约单一来源
    ├── common/database       TypeORM / MySQL 接入
    ├── blackjack             21 点业务模块
    ├── running-fast          跑得快业务模块
    ├── doudizhu              斗地主业务模块
    └── game-record           对局记录
    │
    ▼
MySQL
```

## 2. 前后端职责

| 职责 | 前端 | 后端 |
|---|---|---|
| 页面布局、牌桌渲染 | ✅ | — |
| 选牌、按钮、提示、动画 | ✅ | — |
| 规则合法性判定 | ❌ | ✅ |
| 发牌、洗牌、回合推进 | ❌ | ✅ |
| 胜负判定与结算 | ❌ | ✅ |
| 电脑玩家策略 | ❌ | ✅ |
| 数据库读写 | ❌ | ✅ |

前端**不**保存权威游戏状态：所有对局状态由后端返回，前端仅做展示与操作触发。

## 3. 后端模块划分

| 模块 | 路径 | 职责 |
|---|---|---|
| `HealthModule` | `src/common/health` | 存活探针、数据库连通性检查 |
| `GameCatalogModule` | `src/common/game-catalog` | 大厅目录 `GET /api/games`；规则工厂统一注入展示排序 |
| `Contracts` | `src/common/contracts` | 对外 API 契约单一来源：卡牌、大厅目录、规则、快照、战绩；不依赖任何游戏实现 |
| `DatabaseModule` | `src/common/database` | TypeORM 注册、共享实体（`player` / `game_record`）、迁移执行入口；未配置数据库时优雅跳过 |
| `BlackjackModule` | `src/blackjack` | 21 点规则与对局逻辑（已实现） |
| `RunningFastModule` | `src/running-fast` | 跑得快牌型、回合与电脑策略（已实现，规则见 `docs/running-fast-rules.md`） |
| `DoudizhuModule` | `src/doudizhu` | 斗地主叫分、牌型、回合与电脑策略（已实现，规则见 `docs/doudizhu-rules.md`） |
| `GameRecordModule` | `src/game-record` | 对局记录读写与战绩统计，经 TypeORM Repository 访问 `player` / `game_record` |

**边界约定**

- 每个游戏模块自持规则实现，互不引用对方内部实现。
- 对外 API 类型先落在 `common/contracts/`，再被游戏模块与前端契约对齐；共用牌堆与洗牌放在 `common/cards/`。
- 游戏模块可依赖 `common/` 显式契约与 `game-record` 基础设施；`common/` 不得反向依赖游戏模块或 `game-record`。
- 边界有**两层**校验：
  - `backend/test/boundaries.test.cjs`（`npm run test:boundary`，`npm test` 内含）会**自动发现有 `src/<game>/` 的游戏模块**，断言：游戏之间无互引、`common/` 不反向依赖、`game-record/` 不依赖玩法、每个玩法都登记在 `GAME_CATALOG` 与 `app.module.ts`、前端每个玩法都有 `frontend/src/games/<game>/` 且页面之间无互引、前端不 import 后端。新增玩法无需改动这个文件。
  - 前后端 ESLint 的 `no-restricted-imports` 提供编辑器内即时提示；其规则是**手工列举**的，不随新目录自动扩展，因此**以边界测试为准**。

### 3.1 新增玩法的完整步骤（以 `uno` 为例）

后端：

1. `src/common/contracts/<game>.ts`：新建契约（牌、牌型、对局快照、规则）。
2. `src/common/contracts/index.ts`：追加 `export * from './<game>'`。
3. `src/common/contracts/game-catalog.ts`：`GameId` 联合类型追加 `'<game>'`。
4. `src/common/game-catalog/game-catalog.ts`：`GAME_CATALOG` 追加一条目录项（大厅入口）。
5. `src/<game>/`：新建模块（`deck` / `patterns` / `engine` / `service` / `controller` / `*.module.ts` / `dto/`），规则实现不得引用其它玩法。
6. `src/app.module.ts`：import 并注册模块。
7. `backend/test/<game>.test.cjs`：规则单测（沿用 Node 原生 test）。
8. `backend/eslint.config.mjs`：在 `GAME_IDS` 里加 `<game>`（每个玩法的禁止清单由这个数组自动生成，只改一行）。
9. `docs/<game>-rules.md` + `README.md` 接口表。

前端：

10. `src/api/types.ts`：`GameId` 追加 `'<game>'`（与后端同名同步）。
11. `src/api/<game>.ts`：新建该玩法的类型与请求函数；`src/api/index.ts` 追加一行 `export *`。
12. `src/games/<game>/<Game>Page.tsx`：新建页面（可复用 `components/` 公共组件）。
13. `src/games/registry.ts`：登记一行；`GAME_PAGES` 是 `Record<GameId, ...>`，漏登记会直接编译失败。
14. `frontend/eslint.config.js`：在 `GAME_IDS` 里加 `<game>`（同样只改一行）。

`App.tsx` **无需修改**（由注册表分发）。做完第 1~14 步后跑 `npm run verify && npm test`（`verify` = lint + format:check + typecheck + build），漏掉的登记会被自动拦住。

## 4. 配置加载顺序

`main.ts` 与 `database.module.ts` 首行导入 `common/config/load-env.ts`，
在任何 Nest 模块装配之前把 `.env` / `.env.local` 读入 `process.env`。

原因：`DatabaseModule.forRoot()` 需要在**模块注册阶段**判断数据库是否已配置，
而 `ConfigModule` 提供的 `ConfigService` 要等依赖注入容器启动后才可用，时机过晚。

`ConfigModule.forRoot({ isGlobal: true })` 仍然保留，供业务代码注入 `ConfigService` 读取配置。

## 5. 数据库降级策略

`DB_HOST` / `DB_PORT` / `DB_NAME` / `DB_USER` / `DB_PASSWORD` 五项缺任一项时：

1. 不注册 `TypeOrmModule`；
2 打印一条 `warn` 日志；
3. 服务正常启动，`GET /api/health` 返回 `database: "not-configured"`。

填好 `.env` 后重启即可自动接入，无需改代码。

### 5.1 表结构与迁移

- 实体集中在 `src/common/database/entities/`，由 `DATABASE_ENTITIES` 统一登记，`DatabaseModule` 与迁移 DataSource 共用同一份清单。
- `src/common/database/data-source.ts` 是**脱离 Nest 容器**的 `DataSource`（`synchronize` 恒为 `false`），供 `migrate.ts` 使用。
- `src/common/database/migrate.ts` 是执行入口：校验五项 `DB_*` → 连库 → 若表已存在却无迁移记录则中止（防止误覆盖手工建的表）→ `runMigrations`。
- 命令：`cd backend && npm run db:migrate`（内含 `npm run build`，`.env` 按 `process.cwd()` 加载，必须在 `backend/` 下执行）。

## 6. 认证

当前**未引入**认证与用户体系。

`player` 表已建，但仅保存一条「本机玩家」占位记录（由迁移脚本写入），用于单机模式关联对局记录。
引入账号体系时在此基础上扩字段（如 `password_hash`）并补登录接口，不影响 `game_record` 的外键写法。

## 7. 后续演进点（按需引入，不提前建设）

- 游戏状态存储：内存 Map → Redis（多实例时）
- 通信：REST → WebSocket（仅当需要实时多人时）
- 游戏引擎抽象：出现第 3 个玩法且共用逻辑稳定后再提炼
