# 项目现状快照

> 最后更新：2026-12-04
> 当前阶段：**三游戏可玩、局域网已发布（`http://192.168.73.33`）；2026-12-03 完成 UI 二次迭代（三色纵向渐变背景、`#1A1B2F` 深色卡片、金色强调与金色按钮、三款游戏统一环绕式牌桌）并把 ESLint 升级为类型感知；2026-12-04 补齐 ESLint 第二轮（prettier 门禁、React/a11y、`simple-import-sort`、`noUncheckedIndexedAccess`），并把门禁收敛为一条 `npm run verify`**。剩余：斗地主/跑得快真人多局体验、视觉验收、CI 与提交钩子；仓库仍为 0 提交。（详见第 1、4、17 节）
> 新会话恢复顺序：`AGENTS.md` → 本文 → `docs/architecture.md` → `plans/roadmap.md`

---

## 0. 快速恢复（新会话先看这个）

**当前可访问地址（局域网）**：`http://192.168.73.33` —— nginx 托管 `frontend/dist` + `/api` 反代 3000。

**当前运行态（2026-12-04 09:5x 实测）**：

| 项 | 状态 |
|---|---|
| nginx 80 | 运行中；`sites-enabled/` 只有 `paker-playground`（`default` 已删除）。**12-04 站点配置第 4 次丢失（首页为 nginx 欢迎页），已从 `backups/PakerPlayground-20261204-095019/nginx-paker-playground.conf` 恢复并 reload，首页标题恢复为 `Poker Playground`** |
| 后端 3000 | 运行中；2026-12-04 09:53 用 `setsid nohup npm run start:prod`（`node dist/main.js`）重启，日志 `/tmp/be.log`，`/api/health` 为 `database: connected`；三款游戏 `POST /api/*/games` 均 201 |
| MySQL 3306 | F 盘实例，**8.4.13**；`@@datadir = /mnt/f/21QianYuanYuan/db/mysqldata/` |
| 前端产物 | `dist/assets/index-BsFXDrDh.js` + `index-AO9GbL8w.css`（12-04 重新构建；CSS 未变） |
| 数据库 | `card` 3 表（`game_record` 34 行、`player` 1 行、`migrations` 1 条）、`library_manager` 8 个对象、`student` 1 表 |
| git | 仍是 **0 提交**，84 项改动未提交（详见第 8 节待决策） |

```bash
# 1. 起 F 盘 MySQL 实例（WSL 还原后必做，否则 3306 上是系统的 mysql，看不到 card 库）
bash /mnt/f/21QianYuanYuan/db/start-mysql.sh

# 2. 表结构就位（幂等：已执行过的迁移会被跳过，表结构没变可跳过）
cd /mnt/f/21QianYuanYuan/PakerPlayground/backend && npm run db:migrate

# 3. 启动后端（局域网站点依赖它，必须常驻 3000）
cd /mnt/f/21QianYuanYuan/PakerPlayground/backend && setsid nohup npm run start:prod > /tmp/be.log 2>&1 < /dev/null &

# 4. 确认连通（期望 "database":"connected"）
curl -s http://127.0.0.1:3000/api/health
```

- nginx 是 systemd 服务（`systemctl is-active nginx`）。前端代码改动后跑 `npm --prefix frontend run build` 更新 `dist` 即可，nginx 无需 reload；**浏览器要 Ctrl+F5 强刷**，否则旧 JS 缓存会让人误以为改动没生效（2026-12-02 踩过）。
- **WSL 还原后 nginx 可能只剩 default 站点**（已发生三次，2026-11-26、2026-12-02、2026-12-03）：`sites-enabled/` 里没有 `paker-playground` 时，从最近备份（如 `/mnt/f/21QianYuanYuan/backups/PakerPlayground-20261203-145932/nginx-paker-playground.conf`）恢复 → `sudo ln -sf /etc/nginx/sites-available/paker-playground /etc/nginx/sites-enabled/paker-playground` → 删 `default` → `sudo nginx -t && sudo systemctl reload nginx`。
- 局域网访问依赖 Windows portproxy `0.0.0.0:80 → ::1:80`；访问不了时先查这条规则和 Windows 防火墙 80 入站（规则 `WSL-LAN-80` / `放通 http`，配置文件为「域,专用,公用」，2026-12-02 已核实）。
- 凭据在 `backend/.env`（`DB_USER=mysqlAdmin`，用户名**大小写敏感**）；不要外泄，不要写进任何被提交的文件。
- 库 `card` 的物理数据在 `/mnt/f/21QianYuanYuan/db/mysqldata/`。查不到库先确认 `@@datadir` 是不是这个路径。
- 详细还原路径见第 3 节与 `/mnt/f/21QianYuanYuan/db/README.md`（该文件在项目仓库之外）。
- `npm run db:migrate` 内含一次完整 `nest build`，9p 上约 30–60 秒。
- 当前线上后端用 `start:prod`；**后端源码改动后不重启旧进程不会生效**；先 `npm --prefix backend run build`，再停旧进程重启。9p 上冷启动实测约 1–3 分钟，等待期间 `curl 3000` 失败是正常的。
- 最近还原点：`/mnt/f/21QianYuanYuan/backups/PakerPlayground-20261204-095019`（2026-12-04 09:50，**ESLint 第二轮 + 门禁转绿版**），含 `project.tar.gz` 源码包、`card-full.sql` 数据库 dump（34 条对战记录）、nginx 配置、`MANIFEST.md`、`RESTORE.md` 与 `SHA256SUMS`；备份根目录的 `PakerPlayground-LATEST.txt` 指向它。
  更早的 `PakerPlayground-20261203-145932`（UI 二次迭代 + ESLint 类型感知版）、`PakerPlayground-20261202-114219`（架构预置 + 首版 UI）、`PakerPlayground-20261127-100034`（斗地主 + 紫色大厅基准版）、`PakerPlayground-20261127-094050`、`PakerPlayground-20261126-145015` 仍保留。所有备份均排除 `node_modules` 与 `backend/.env`。

## 0.1 现状要点（按时间倒序，优先阅读）

### 2026-12-04（最新，详见第 17.5 节）

- ESLint 第二轮落地：prettier 接入（`eslint-config-prettier` + `format` / `format:check`）、前端 React / jsx-a11y、两端 `simple-import-sort`、两端 `noUncheckedIndexedAccess`。
- 门禁收敛：根 `package.json` 新增 `format:check` 与 `verify`（lint → format:check → typecheck → build）。
- 修复：升级后 `npm run lint` 有 37 处报错（后端 27 个文件导入未排序，前端 9 处排序 + 1 处 `jsx-no-comment-textnodes`）、`format:check` 有 31 个文件不合规（后端 17 + 前端 14）、`typecheck` 有 23 处类型错误（后端 22 + 前端 1，均由 `noUncheckedIndexedAccess` 引起），已分别用 `eslint --fix` / `prettier --write` / 显式 `undefined` 收窄修正，未改规则行为；`.eslintcache` 已加入 `.gitignore`。
- 仍未做：CI、husky/lint-staged 提交钩子。
- 还原点：`backups/PakerPlayground-20261204-095019`（源码包 + `card-full.sql` 34 条记录 + nginx 配置 + 校验值），`PakerPlayground-LATEST.txt` 已指向它。
- 环境：备份时 WSL 刚还原——3306 一度是系统 mysql（`/var/lib/mysql`，已用 `db/start-mysql.sh` 切回 F 盘实例）；nginx 站点配置第 4 次丢失、首页是默认欢迎页（已从备份恢复并 reload）；后端 3000 未运行（已用新 `dist` 重启）。

### 2026-12-03（详见第 17 节）

- UI 二次迭代：三色纵向渐变背景 `#5A50B4 → #312E6B → #121020`；大厅三块面板与三张玩法卡片底色 `#1A1B2F`；金色强调 `#F5C451` + `NeonButton` 的 `gold` 变体。
- 三款游戏统一环绕式牌桌：斗地主/跑得快为「左上 A、右上 B、中央出牌区、底部手牌」，21 点为「庄家居中、中央留白、手牌置底」；规则与战绩移到牌桌下方。
- ESLint 升级：两端启用类型感知（`projectService` + `recommendedTypeChecked`），新增命名/复杂度/不变量规则，后端测试文件纳入 lint；清理 18 处冗余断言等。
- 运行态：MySQL 8.4.13；后端 3000 常驻，`/api/health` 为 `connected`；nginx 站点第三次丢失后已恢复；前端产物 `index-CyYIRaVA.js` + `index-AO9GbL8w.css`。
- 备份：`backups/PakerPlayground-20261203-145932`（含源码包、`card-full.sql`、nginx 配置与 `RESTORE.md`）。

### 斗地主已上线（2026-11-27）

- 新增三人斗地主：本机玩家 + 2 名电脑玩家，54 张牌（含大小王），叫分抢地主。
- 后端 `backend/src/doudizhu/`：独立牌堆与点数、牌型识别与比较、叫分/出牌/过牌状态机、电脑贪心策略、内存 Map 与战绩落库。
- 支持牌型：单张、对子、三张、三带一、三带二、顺子、连对、飞机（含带单/带对）、炸弹、王炸。
- 前端新增 `frontend/src/games/doudizhu/DoudizhuPage.tsx`：叫分、底牌、出牌区、手牌选中、规则与战绩；大厅新增斗地主卡片和大小王预览。
- 接口：`GET /api/doudizhu/rules`、`POST /api/doudizhu/games`、`GET /api/doudizhu/games/:id`、`POST /api/doudizhu/games/:id/bid|play|pass`。
- 规则细节见 `docs/doudizhu-rules.md`；当时后端单测 32 条通过，现为 **38 条**（新增 6 条架构边界守卫）。

### 21 点已按新规则重构

- 仍是**单人玩家 VS 电脑庄家**。
- 开局双方各发 **1 张牌**。
- 第一回合玩家可以额外加抽 1 张，**整局仅一次**。
- 从第二回合起，每次抽牌**玩家和庄家各抽 1 张**，没有停牌操作。
- 任意一方超过 21 点即爆牌；双方同时爆牌按平局。
- 无人爆牌时，牌堆不足 2 张、无法再开下一回合就直接按点数结算，更接近 21 点的一方获胜。
- 每局可**弃牌重抽一次**：弃掉当前整手牌，重新抽 1 张。
- 接口已改为 `POST /api/blackjack/games/:id/bonus-draw`、`/draw`、`/redraw`；旧 `/hit`、`/stand` 已删除。
- 快照新增 `round`、`canBonusDraw`、`canRedraw`，庄家牌不再隐藏。

### 当前 UI 方向（2026-12-02 更新，取代第 14 节）

- **页面**：保留原黑紫深色赛博风（深色玻璃面板、冷蓝/紫色描边），**只把背景**换成高亮低饱和紫（`index.css` 的 `body` 与 `LobbyBackdrop`）；直接落在背景上的少量文字改用深色。
- **卡牌**：白色牌面；左上角 + 右下角（倒置）是数字/字母，正中是花色符号；牌背白底无花纹，中央仅一个黄色 **♢** 字形；大小王牌背相同，正面为竖排「Joker」。
- **游戏房间**：紫色丝绒横向长方桌（`GameLayout`）。三人玩法两名对手的出牌区在左上/右上、我在下方；两人玩法对手出牌区正对面、我在下方。**暂不做聚光灯**。
- 关键文件：`frontend/src/index.css`、`components/cards/PlayingCard.tsx`、`components/layout/GameLayout.tsx`、`components/layout/SeatPanel.tsx`、`components/lobby/LobbyBackdrop.tsx`。
- `.ui-snapshots/` 是历史风格快照，**不要直接覆盖当前功能源码**。

### 当前验证状态（2026-12-02）

- 后端 `lint` / `typecheck` / `build` 通过。
- 后端单测 **38 条全部通过** = 12 条 21 点 + 8 条跑得快 + 12 条斗地主 + **6 条架构边界守卫**（`test/boundaries.test.cjs`）。
- 前端 `lint` / `typecheck` / `build` 通过（含本轮 UI 改版后的多次重建）。
- **21 点 10 局狗粮测试**（经局域网真实接口）：10/10 局正常结算，战绩 `total` 12 → 22，`persisted: true`；异常路径 10/10 次「结束后继续操作」返回 409、非法对局 id 返回 404。
- `db:migrate` 幂等复跑：「没有待执行的迁移」，库内表 `game_record` / `migrations` / `player`。
- 局域网 `http://192.168.73.33/` 返回 200，`/api/games` 含三款游戏，`/api/health` 为 `database: connected`，`POST /api/{blackjack,doudizhu,running-fast}/games` 均返回 201。
- **仍未验证**：斗地主 / 跑得快的真人多局体验；浏览器视觉验收（本机未安装 Chromium，无法截图）。

## 1. 一句话现状

三款玩法（21 点、跑得快、斗地主）后端规则、状态机、战绩落库与前端对局页均已交付，`lint` / `typecheck` / `build` 通过，后端单测 **38 条**（含 6 条架构边界守卫）。
MySQL 真实接入（`health` 为 `connected`），表结构由 TypeORM 迁移管理；前端经 nginx 发布到局域网 `http://192.168.73.33`，当前进程均在运行。
架构上已具备「新增玩法不影响已有玩法」的自动校验（边界测试 + 前端 API 分层 + 页面注册表，见第 15 节）。
ESLint 已升级为**类型感知**（`projectService`，`recommendedTypeChecked`）+ 命名/复杂度/项目不变量守卫，后端测试文件也纳入 lint（见第 17 节）；2026-12-04 再补 prettier 格式门禁、前端 React/a11y、两端 `simple-import-sort` 与 `noUncheckedIndexedAccess`（见第 17.5 节）。
UI 为「三色纵向渐变背景（`#5A50B4 → #312E6B → #121020`）+ `#1A1B2F` 深色卡片 + 金色强调/按钮 + 白牌面/♢牌背 + 紫色丝绒横桌 + 三款游戏统一环绕式牌桌」（见第 17 节）。
**仍剩：斗地主/跑得快的真人多局体验、视觉验收；仓库仍为 0 提交。**

## 2. 已交付内容（文件级地图）

### 根目录

| 路径 | 作用 |
|---|---|
| `package.json` | 根级脚本：`install:all` / `dev:backend` / `dev:frontend` / `build` / `lint` / `format:check` / `verify` / `typecheck` / `test` |
| `.gitignore` | 已忽略 `node_modules`、`dist`、`*.tsbuildinfo`、`.env*`（保留 `.env.example`） |
| `.prettierrc.json` | 格式化约定 |
| `AGENTS.md` | AI 协作约定、边界、自检清单 |
| `README.md` | 快速开始 + 接口表 |

### 后端 `backend/`

| 路径 | 作用 |
|---|---|
| `src/main.ts` | 入口：首行加载 `.env` → 全局前缀 `/api` → CORS → `ValidationPipe` → 监听 3000 |
| `src/app.module.ts` | 根模块，注册 6 个业务模块（Health / GameCatalog / Blackjack / RunningFast / Doudizhu / GameRecord）+ `DatabaseModule.forRoot()` |
| `src/common/config/load-env.ts` | **在模块装配前**把 `.env`/`.env.local` 读入 `process.env`，被 `main.ts` 与 `database.module.ts` 首行导入 |
| `src/common/database/database.module.ts` | 五项 `DB_*` 齐全才注册 `TypeOrmModule`，否则 `Logger.warn` 并降级启动；`entities` 显式声明共享实体 |
| `src/common/database/entities/` | `player.entity.ts` / `game-record.entity.ts` / `index.ts`（`DATABASE_ENTITIES` 集中登记） |
| `src/common/database/data-source.ts` | 迁移专用 `DataSource`，与 Nest 容器解耦，`synchronize` 恒为 `false` |
| `src/common/database/migrate.ts` | 迁移执行入口：配置闸门 → 连库 → 防误覆盖检查 → `runMigrations` → 打印结果 |
| `src/common/database/migrations/1763424000000-create-player-and-game-record.ts` | 建 `player` / `game_record` 表 + 两个索引 + 本机玩家种子（显式 SQL） |
| `src/common/health/` | `GET /api/health`，返回服务信息 + `database` 三态（`connected` / `unreachable` / `not-configured`） |
| `src/common/game-catalog/` | `GET /api/games` 大厅目录；`game-rules.ts` 定义跨游戏共享契约 `GameRulesPayload` |
| `src/common/cards/` | 21 点与跑得快共用的 52 张牌堆与 Fisher-Yates 洗牌；斗地主在 `src/doudizhu/deck.ts` 自带 54 张牌 |
| `src/common/contracts/` | 对外 API 契约单一来源：卡牌、大厅目录、规则、21 点/跑得快/斗地主快照、战绩 |
| `src/blackjack/` | `rules.ts` 点数与胜负判定、`game.ts` 多回合状态机（加抽/抽牌/弃牌重抽）、service 内存 Map + 战绩落库、controller 6 个接口（含 `/rules`，`status: 'playable'`） |
| `src/running-fast/` | `patterns.ts` 牌型识别/比较/枚举、`engine.ts` 三人回合状态机与电脑策略、service、controller 5 个接口（含 `/rules`，`status: 'playable'`） |
| `src/doudizhu/` | `deck.ts` 54 张牌与点数、`patterns.ts` 牌型识别/比较/枚举、`engine.ts` 叫分与三人状态机、service、controller 6 个接口（含 `/rules`，`status: 'playable'`） |
| `src/game-record/` | TypeORM Repository 读写：`GET /api/game-records` 读库、`GET /api/game-records/stats` 统计；未配置数据库时降级占位 |
| `package.json` | `db:migrate`：`npm run build && node dist/common/database/migrate.js`；`test` / `test:unit`：Node 原生单测；`test:boundary`：只跑架构边界守卫 |
| `test/*.test.cjs` | 规则单测（blackjack / running-fast / doudizhu）+ `boundaries.test.cjs`（自动发现游戏目录，校验依赖方向与装配完整性） |
| `tsconfig.json` | `module`/`moduleResolution` = **`nodenext`**，`rootDir: ./src`，`outDir: ./dist`，`strict` |
| `eslint.config.mjs` | 扁平配置：类型感知（`recommendedTypeChecked`）+ 命名/复杂度 + `simple-import-sort` + 边界与项目不变量守卫，末尾接 `eslint-config-prettier`；`lint` 脚本同时检查 `src/**/*.ts` 与 `test/**/*.cjs` |
| `.prettierrc.json` | 后端 prettier 配置（`format` / `format:check` 使用） |
| `.env` / `.env.example` | 真实凭据只在 `.env`（已 gitignore）；`.env.example` 保持空白模板 |

### 前端 `frontend/`

| 路径 | 作用 |
|---|---|
| `src/App.tsx` | 大厅 + 视图切换；页面由 `games/registry.ts` 的 `GAME_PAGES` 分发，启动时拉 `/api/health` 与 `/api/games` |
| `src/api/http.ts` | `fetch` 封装（POST/JSON body、`ApiError` 解析 Nest 错误消息） |
| `src/api/types.ts` | 与后端 `common/contracts` 对齐的共享类型（含 `GameId`） |
| `src/api/platform.ts` | 与玩法无关的接口：health / games / rules / 战绩 |
| `src/api/blackjack.ts`、`running-fast.ts`、`doudizhu.ts` | 各玩法自己的类型与请求函数；新增玩法只需新建一个文件 |
| `src/components/cards/PlayingCard.tsx` | 扑克牌公共组件：白牌面 + 黄色 `♢` 牌背 + 竖排 Joker |
| `src/components/layout/GameLayout.tsx` | 游戏页外壳：标题 + 紫色丝绒横向长方牌桌 |
| `src/components/layout/SeatPanel.tsx` | 牌桌座位面板（对手/自己），当前行动者用描边区分，无聚光灯 |
| `src/games/registry.ts` | `GAME_PAGES: Record<GameId, ComponentType<{onBack}>>`，新增玩法必须登记 |
| `src/components/lobby/GameCard.tsx` | 大厅游戏卡片 |
| `src/components/stats/GameStatsPanel.tsx` | 战绩面板：读 `game-records/stats` 与列表，按 refreshKey 刷新 |
| `src/games/blackjack/BlackjackPage.tsx` | 21 点对局页：回合状态、加抽、下一回合双方抽牌、弃牌重抽、结果与战绩 |
| `src/games/running-fast/RunningFastPage.tsx` | 跑得快对局页：三家座位、选牌、出牌/过牌、结果与战绩 |
| `src/games/doudizhu/DoudizhuPage.tsx` | 斗地主对局页：叫分、底牌、三家座位、选牌、出牌/过牌、结果与战绩 |
| `src/index.css` | `@import 'tailwindcss'` + `@theme` 黑紫蓝色板（`void-*` / `neon-*` / `acid-lime` / `acid-yellow`）与星点网格背景 |
| `vite.config.ts` | Tailwind v4 插件 + `/api` 代理到 `http://localhost:3000` |
| `eslint.config.js` | 前端扁平配置：React + `jsx-a11y` + hooks/refresh + 类型感知（`src` 内）+ 页面隔离规则 + `simple-import-sort`，末尾接 `eslint-config-prettier` |

## 3. 数据库现状（2026-11-18 落地）

| 项 | 值 |
|---|---|
| 库名 | `card`（`utf8mb4` / `utf8mb4_unicode_ci`） |
| 实例 | **用户级实例**，数据目录在 `/mnt/f/21QianYuanYuan/db/mysqldata`（F 盘，可跨 WSL 还原） |
| 账号 | `mysqlAdmin`（**大小写敏感**，不是 `mySQLAdmin` / `mySqladmin`） |
| 启动方式 | `bash /mnt/f/21QianYuanYuan/db/start-mysql.sh`（每次 WSL 还原后需重新执行） |
| 表 | `player`（含 1 条「本机玩家」种子）、`game_record`（2026-12-03 为 34 行）、`migrations`（1 条） |
| 建表命令 | `cd backend && npm run db:migrate`（幂等，重复执行只跳过） |
| 备份 | ① 项目级快照：`/mnt/f/21QianYuanYuan/backups/PakerPlayground-20261203-145932/card-full.sql`（最新）；② 三库历史 dump：`/mnt/f/21QianYuanYuan/db/backup/`（`card-20261120-0956-full.sql`、`student-20261120-0956-full.sql`、`library_manager-20261120-0956-full.sql`），均为 mysqldump `--databases`，含建库/建表/数据 |
| 还原演练 | 2026-11-20 已实测三份 dump：库名替换后导入空库，数据与原库一致（card 3 表/1 玩家/4 对局、student message 5 行、library_manager book 23 行）；演练库已清理 |

> 注意：系统自带的 systemd `mysql` 服务已停用，它里面没有任何业务数据。若 `systemctl start mysql` 抢回 3306，业务数据会写到 WSL 虚拟盘而非 F 盘。
>
> **数据持久化有两层**：① `mysqldata` 数据目录（F 盘，WSL 还原后跑 `start-mysql.sh` 即原样回来，首选）；② `backup/*.sql` dump 快照（数据目录损坏或需要跨机器时才导入）。
> dump 是快照；后端持续写对局记录，**每次收工前应重新导出一次**，否则新增记录不在备份里。

### 3.1 从 dump 还原（下次会话直接照做）

```bash
# 1. 起 F 盘实例（若 mysqldata 完好其实无需还原，直接这步即可）
bash /mnt/f/21QianYuanYuan/db/start-mysql.sh

# 2. dump 含 CREATE DATABASE/USE 原库名，直接导入即可覆盖式还原到原库：
mysql -h 127.0.0.1 -P 3306 -u mysqlAdmin -p'库名' < /mnt/f/21QianYuanYuan/db/backup/card-20261120-0956-full.sql

# 3. 验证
mysql -h 127.0.0.1 -P 3306 -u mysqlAdmin -p -e 'SELECT COUNT(*) FROM card.game_record;'
```

补充：三个业务库为 `card`（本项目）、`student`（通讯录网站）、`library_manager`（图书馆）；凭据与更多实例说明见 `/mnt/f/21QianYuanYuan/db/README.md`。

## 4. 验收记录

### 2026-12-11（收尾测试 P0-1 ~ P0-3：E2E 骨架 + 反例 + 不变量）

| 检查项 | 结果 |
|---|---|
| 装配重构 | 新增 `backend/src/app-factory.ts`（`createApp`：前缀 / CORS / ValidationPipe）与 `common/config/app-options.ts`（唯一环境读取点）；`main.ts` 改为复用，E2E 与生产共用同一份装配 |
| 接口级 E2E | 新增 `backend/test/api.e2e.cjs`（19 条）+ 脚本 `test:e2e`；启动前把 `DB_*` 占位为空串，`DatabaseModule` 稳定判定「未配置」，不依赖本机 MySQL |
| E2E 覆盖 | health / 大厅 / 三款规则契约 / 开局快照 / 未知 id 404 / 白名单外字段 400 / 叫分越界 / 非法出牌（空数组、重复牌、手牌外牌、超长数组、非数组）/ 阶段守卫 409 / 终局后操作 409 且状态冻结 / 并发重复加抽一成一败 / 两局状态隔离 / 无库时战绩占位 |
| 不变量测试 | 新增 `backend/test/invariants.test.cjs`（7 条，`npm test` 内含）；用引擎可注入随机源固定 120 个 seed，覆盖洗牌双射、发牌守恒、叫 3 分定庄守恒、21 点牌数守恒、三款游戏 800 步内收敛 |
| 伪实现审计 | 全库无 `NODE_ENV` 分支、无空 `catch`、无 fixture 特判；`health.service` 原直接读 `process.env.npm_package_version`，已收敛到 `common/config/app-options.ts` 的 `resolveServiceVersion()` |
| 架构守卫（新增 3 条） | `boundaries.test.cjs`：环境变量只允许 `common/config` 与 `common/database` 读取、生产代码禁 `NODE_ENV`、应用装配只能来自 `app-factory.ts`；用临时探针文件做过负向验证，三条全部报错，探针已删除 |
| 遗留兜底 | `running-fast/engine.ts` 的 `leader?.seat ?? 0`（D-04）、`doudizhu/engine.ts` 的 `highestBidder ?? 0`（三家不叫时本机以 1 分成地主，规则已写明，保留） |
| 独立视角复核 | 用不带上下文的子代理、只依据规则文档（不读 src / test）重推 194 条业务承诺；据此补 9 条最易漏的边界测试（`test/rules-edge.test.cjs`）：等点数与长度不同不可压、A2345 主点数按 5、过牌计数必须被中间出牌重置、2 不进连对、飞机翅膀约束、双方同时爆牌判平、牌堆剩 2 张仍可成回合、重抽不消耗加抽 |
| D-05（已修） | 跑得快把 `22 33 44` 识别成连对，与「2 参与顺子但不参与连对」冲突；`running-fast/patterns.ts` 补上 2 的排除并加回归测试 |
| 覆盖盲区（已知） | ① 30 分钟 TTL 清理需注入时钟；② 真实落库与战绩统计需连真库（E2E 目前走无库占位）；③ 越权/非本机回合在 HTTP 层不可达（接口无 seat 参数，服务端总推进到座位 0）；④ 并发两次 `draw` 文档未定义语义；⑤ 电脑「最弱一手」的量化口径文档未定义 |
| 文档冲突（已记录） | 跑得快 ♦3 可能落入底牌（D-04）；21 点「任意一方超过 21 点立即结束」与「双方同时爆牌按平局」互相牵扯——实测玩家先爆时庄家仍抽完本回合，故平局可成立 |
| 门禁 | `lint` / `format:check` / `typecheck` 退出码 0；单测 **58 / 58**（38 规则 + 7 不变量 + 10 边界 + 9 独立复核补测）；E2E **19 / 19**；E2E 连跑 15 次与 8 次均无抖动 |
| CI 与钩子 | 新增 `scripts/ci.sh`（lint → format → typecheck → build → unit → e2e，失败即退出，日志写 `.ci-logs/` 且不入库）、`scripts/hooks/{pre-commit,pre-push}` 与 `scripts/install-hooks.sh`；钩子已安装到 `.git/hooks` |
| 负向验证 | 故意写入类型错误 + 格式漂移 + 跨游戏引用：pre-commit 钩子退出码 1、`format:check` 退出码 1、边界守卫精确报出越界文件；删除后 `ci.sh` 全链路 6/6 PASS（`CI_EXIT=0`） |
| D-01（已修） | 21 点重复加抽 / 重复弃牌重抽原本返回 **500**；新增 `BlackjackRuleError`，服务层 `runRuleAction` 把规则违例翻译成 **409**，其它异常照旧上抛 |
| D-02（待决策） | `POST /games` 会自动推进电脑回合，斗地主可能直接返回 `playing`、跑得快可能已出牌，HTTP 层无随机源注入；引擎 `startGame` / `createGame` 已支持 `random` 参数，可按 seed 复现 |
| D-03（待确认） | `RunningFastSnapshot` 无 `lastPlaySeat`（`DoudizhuSnapshot` 有），前端无法得知谁出的牌 |
| D-04（已修） | 跑得快随机移出 4 张底牌，约 7.7% 的对局会连 ♦3 一起移出，`startGame` 原本以 `leader?.seat ?? 0` 静默回退座位 0。修复：发牌后若 ♦3 落在移出的 4 张里，与随机一张手牌互换，兜底改为显式报错；规则文档补「♦3 必定发到某一家」；2 万 seed 抽样 0 违例 |
| 交付文档 | 新增 `docs/test-plan.md`（分层 / 矩阵 / 不测项 / 缺陷分级）与 `docs/test-report.md`（结果、D-01~D-05 缺陷表、承诺→测试入口、信任边界声明）；README 增「测试与门禁」章节，并修正 `/rules` 数量「两个 → 三个」 |
| 前端最小验证 | 本机无浏览器，未做 UI 自动化；替代证据为：前端构建纳入 `ci.sh`、新增「前端不得复制后端判定逻辑」守卫（10 条边界中第 10 条）、无浏览器链路冒烟（见下）、UI 人工走查清单 `docs/ui-checklist.md` |
| 无浏览器冒烟（2026-12-11） | 后端 `node dist/main.js` + Vite dev 同起：`GET /` 200 且含 `#root`；`/src/main.tsx` 200；`/api/health` 经代理返回 ok；`/api/games` 返回三款；经代理 `POST /api/blackjack/games`、`/draw` 正常（round 1→2）；未知 id 仍 404 |
| 环境发现 | 本机 3306 是系统 mysql，**没有 `card` 库**（后端按 `.env` 启动时报 `Unknown database 'card'`，TypeORM 重试耗尽后退出）。冒烟时用空 `DB_*` 启动以跳过数据库；若要用战绩功能，需先跑 `/mnt/f/21QianYuanYuan/db/start-mysql.sh` 切回用户级实例 |

### 2026-12-10（收尾测试阶段 0：基线冻结）

| 检查项 | 结果 |
|---|---|
| 环境 | WSL2（`6.18.33.2-microsoft-standard-WSL2`，`systemd` 为 pid 1）；工作区在 WSL 虚拟盘内 `/home/student/work/PokerPlayground`，虚拟盘文件为 `F:\21QianYuanYuan\ext4.vhdx` |
| 门禁 `npm run verify` | **退出码 0**：lint（前后端，含 `test/**/*.cjs`）→ format:check（All matched files use Prettier code style）→ typecheck → build 全部通过 |
| 单测 `npm test` | **退出码 0**：`tests 38 / pass 38 / fail 0`，耗时 211 ms（4 个文件：21 点 12 + 斗地主 12 + 跑得快 8 + 边界 6） |
| 基线提交 | 仓库首次提交（此前 0 提交），标签 `v0.1.0-baseline`；`.codebuddy/` 纳入 `.gitignore`，`.ui-snapshots/` 作为设计历史保留 |
| 证据日志 | 本次门禁与单测输出留存于 `/tmp/p0-baseline.log`（未入库） |
| 已确认缺口 | 前端 0 测试；无接口级 E2E（现有单测直接 `require('../dist/...')`，不经 HTTP）；无 CI；`boundaries.test.cjs` 覆盖 6 条架构断言 |
| 文档路径待统一 | AGENTS.md / status.md 记录的根目录为 `/mnt/f/21QianYuanYuan/PakerPlayground`，本机实际工作区在 WSL 虚拟盘内、F 盘同名目录为空；待人工确认后统一 |

### 2026-12-04（ESLint 第二轮 + 门禁转绿）

| 检查项 | 结果 |
|---|---|
| ESLint 第二轮 | prettier（`eslint-config-prettier` + `format` / `format:check`）、前端 React / jsx-a11y / react-hooks / react-refresh、两端 `simple-import-sort`、两端 `noUncheckedIndexedAccess` 全部落地 |
| 存量修复 | 后端 27 个文件导入排序；31 个文件 prettier 格式（后端 17 + 前端 14）；`App.tsx` 的 `jsx-no-comment-textnodes` 1 处；`noUncheckedIndexedAccess` 引起的 23 处类型错误（后端 22 + 前端 1）全部修完，**未改规则行为** |
| 门禁 | 根 `package.json` 新增 `format:check` 与 `verify`（lint → format:check → typecheck → build）；`.eslintcache` 加入 `.gitignore` |
| 后端 | `lint`（含 `test/**/*.cjs`）/ `format:check` / `typecheck` / `build` 通过；单测 **38 条全部通过**（12 + 8 + 12 + 6） |
| 前端 | `lint` / `format:check` / `typecheck` / `build` 通过；产物 `index-BsFXDrDh.js` + `index-AO9GbL8w.css` |
| 环境恢复 | WSL 还原后 3306 是系统 mysql（`/var/lib/mysql`），已跑 `db/start-mysql.sh` 切回 F 盘实例（`card` 3 表：34 / 1 / 1）；nginx 站点第 4 次丢失，已恢复并 reload；后端 3000 已用新 `dist` 重启 |
| 还原点 | `backups/PakerPlayground-20261204-095019`（源码包 + `card-full.sql` + nginx 配置 + `MANIFEST.md` / `RESTORE.md` / `SHA256SUMS`），`LATEST.txt` 已指向它 |
| 未验证 | 斗地主 / 跑得快真人多局体验、视觉验收（本机无浏览器） |

### 2026-12-02（架构预置 + UI 调整 + 狗粮测试）

| 检查项 | 结果 |
|---|---|
| 站点发布 | 从备份恢复 nginx 站点（`paker-playground`），删除 `default`；Windows portproxy 与防火墙规则已核实；`http://192.168.73.33/` 返回 200 |
| 后端 | `lint` / `typecheck` / `build` 通过；`start:prod` 常驻 3000；`/api/health` 为 `database: connected` |
| 数据库 | 幂等 `db:migrate` 通过（无待执行迁移）；`card` 3 表、`library_manager` 8 对象、`student` 1 表 |
| 架构预置 | 新增 `backend/test/boundaries.test.cjs`（6 条自动边界断言，`npm run test:boundary`）；前端 `api/` 按玩法拆分；`games/registry.ts` 页面注册表；`App.tsx` 改为查表渲染 |
| ESLint | 前后端跨玩法规则改为由 `GAME_IDS` 数组生成；用临时违规文件实测两端均能报错 |
| 单测 | **38 条全部通过**（32 规则 + 6 边界） |
| 狗粮测试 | 21 点经局域网接口连打 10 局，全部正常结算并落库（`total` 12 → 22）；结束后重复操作 409、非法 id 404 |
| UI 调整 | 页面保持黑紫深色、仅背景改高亮低饱和紫并要求纵向渐变；白牌面 + 黄色 `♢` 牌背 + 竖排 Joker；游戏房间紫色丝绒横桌与倒品字座位（无聚光灯）；大厅卡牌预览改整齐扇形并去掉黑框；顶部大字「接入牌局」 |
| 前端 | `lint` / `typecheck` / `build` 通过；产物 `index-C6pyn1hA.js` / `index-c5sPxbnA.css` 已由 nginx 托管 |

### 2026-11-18（数据库落地）

| 检查项 | 结果 |
|---|---|
| `npm --prefix backend run typecheck` | 通过 |
| `npm --prefix backend run lint` | 通过 |
| `npm --prefix backend run build` | 通过 |
| `npm --prefix backend run db:migrate`（首次） | 执行 `CreatePlayerAndGameRecord1763424000000`，建表成功 |
| `npm --prefix backend run db:migrate`（重复） | 「没有待执行的迁移，数据库已是最新」，幂等成立 |
| 表结构 | `bigint unsigned` 主键、`uk_player_nickname` 唯一索引、`ENUM('win','lose','draw','aborted')`、`JSON`、两个命名索引、外键 `fk_game_record_player` 全部与 `docs/database.md` 一致 |
| 种子数据 | `player` 中 1 条 `nickname='本机玩家'` |
| `GET /api/health` | `{"status":"ok",...,"database":"connected"}` |
| `GET /api/game-records` | 仍为 `{"items":[],"total":0,"persisted":false}`（符合预期，未接读写） |
| 备份 | `db/backup/card-20261118-1129-full.sql` 生成成功 |
| 还原演练 | 把 dump 导入临时库 `card_restore_test`：3 张表、种子玩家、迁移记录全部恢复；演练库已 `DROP` 清理 |
| 物理落盘 | `mysqldata/card/` 下存在 `game_record.ibd`、`migrations.ibd`、`player.ibd` |

### 2026-11-27（斗地主接入）

| 检查项 | 结果 |
|---|---|
| 斗地主规则 | 54 张牌、随机起叫与递增叫分、地主获得底牌先出、完整牌型（含飞机带单/带对、炸弹、王炸）、连续两家过牌恢复自由出牌 |
| 后端 | `lint` / `typecheck` / `build` 通过；`test:unit` **32 条全部通过**（新增 12 条斗地主） |
| 前端 | `lint` / `typecheck` / `build` 通过；大厅新增斗地主入口，对局页支持叫分/出牌/过牌与大小王展示 |
| 接口 | 新增 `GET /api/doudizhu/rules`、`POST /api/doudizhu/games`、`GET /api/doudizhu/games/:id`、`POST /api/doudizhu/games/:id/bid|play|pass` |
| 文档 | 新增 `docs/doudizhu-rules.md`，同步 `README.md` / `docs/architecture.md` / `docs/status.md` / `plans/roadmap.md` |
| 局域网发布 | nginx 站点 `paker-playground` 已启用并重载；`http://192.168.73.33/` 返回 200，`/api/health` 为 `database: connected`，`/api/games` 含三款游戏；Windows portproxy `0.0.0.0:80 → ::1:80` 与防火墙放行规则 `WSL-LAN-80` / `放通 http` 均存在 |
| 大厅 UI 改版 | 大厅改为深紫→黑紫多层柔光 + 轻微呼吸光晕；仅大厅挂载 `LobbyBackdrop`，游戏页保持黑紫蓝赛博风；前端 `lint` / `typecheck` / `build` 通过，局域网首页与新资源均返回 200 |

### 2026-11-26（21 点重构 + UI 改版 + 文案清理）

| 检查项 | 结果 |
|---|---|
| 21 点规则 | 改为多回合双方抽牌：开局各 1 张，第一回合可加抽 1 张，之后每回合双方各抽 1 张；无停牌；爆牌判负，双方爆牌平局；牌堆不足 2 张时按点数结算；每局可弃牌重抽一次 |
| 21 点接口 | 新增 `/bonus-draw`、`/draw`、`/redraw`；移除 `/hit`、`/stand`；`README.md` 接口表已同步 |
| 前端 21 点页 | 增加回合数、加抽、下一回合抽牌、弃牌重抽和规则说明；删除停牌按钮 |
| 后端单测 | `npm --prefix backend run test:unit`：**20 条全部通过**（12 条 21 点 + 8 条跑得快） |
| 前后端自检 | 后端 `lint` / `typecheck` / `build` 通过；前端 `lint` / `typecheck` / `build` 通过 |
| 真实 API 冒烟 | 开局 → 加抽 → 下一回合 → 弃牌重抽 → 打到结束 → 战绩写入 `game_record`，`persisted: true` |
| UI 改版 | 大厅与游戏页改为黑紫蓝深色玻璃风；游戏页台面和庄家/玩家区提亮；牌面改深紫底 + 黄绿色赛博朋克描边；大厅卡牌预览改为一大一小、一正一反错落 |
| 玩家化文案 | 页面删除“数据库 / 后端 / 前端 / 快照 / 规则引擎 / RULESET / TELEMETRY”等技术字样，改为玩家能理解的提示 |
| 局域网发布 | 新前端产物已由 nginx 托管，`http://192.168.73.33/` 返回 200，`/api/health` 为 `database: connected` |
| 浏览器验证 | IDE 预览已重新打开；浏览器自动化截图仍受 Chromium 下载问题限制，以构建产物、HTTP 和真实 API 冒烟为准 |

### 2026-11-25（长期扩展补强）

| 检查项 | 结果 |
|---|---|
| 契约层 | 新增 `backend/src/common/contracts/`，卡牌、大厅目录、规则、21 点/跑得快快照、战绩类型统一由契约层导出，游戏模块只消费不再各自定义 |
| 规则接口 | 两个 `/rules` 新增 `displayOrder`（`ranks` / `suits`），由 `common/game-catalog/game-rules.ts` 工厂统一注入；前端跑得快页面移除本地牌序常量，改读该字段 |
| 边界自动校验 | 前后端 ESLint 增加 `no-restricted-imports`：禁止游戏模块互引、禁止前端依赖后端实现、禁止 `common/` 反向依赖业务模块；用临时违规文件实测均能报错后删除 |
| 文档同步 | `AGENTS.md`、`docs/architecture.md`、`README.md` 接口说明已同步新边界与 `displayOrder` 字段 |
| 自检 | `npm run lint` / `typecheck` / `build` / `test` 全通过；16 条单测 `pass 16 / fail 0` |
| 局域网发布 | 用最新构建产物重启后端并重载 nginx 站点 `paker-playground`；`http://192.168.73.33/` 返回 200、标题 `Poker Playground`，`/api/health` 为 `database: connected`，`POST /api/blackjack/games` 返回 201 |
| 全站 UI 改造 | 大厅、卡牌、公共布局、21 点、跑得快与战绩面板均切换为赛博朋克/二游科技 HUD 风格；`frontend` 的 `lint` / `typecheck` / `build` 通过，新产物已发布；`http://192.168.73.33/` 返回 200，两个 `/rules` 仍带 `displayOrder`，两个开局接口均返回 201 |
| 配色预览 | 按“绿色主导、青蓝勾线、黄色高亮、蓝色承托、少量紫色辅助、粉色仅保留红桃/方块”调整全站配色；错误色改为暖橙。已保存初始赌场版与改色前赛博版快照到 `.ui-snapshots/`；`lint` / `typecheck` / `build` 通过并发布。浏览器截图工具因 Chromium 下载卡住不可用，按计划回退为构建产物与 HTTP 冒烟验证 |

### 2026-11-20（前端接入 + 局域网发布 + A1 浏览器验证）

| 检查项 | 结果 |
|---|---|
| 前端接入 | `client.ts` 对局/战绩请求函数与共享类型、21 点页、跑得快页、战绩面板全部接入；`lint` / `typecheck` / `build` 通过 |
| 接口联调 | 经 Vite 代理真实冒烟 21 点开局→停牌→结算落库、跑得快开局→出牌、战绩读库正确 |
| nginx 发布 | 站点 `paker-playground` 已启用（80 端口 default_server），静态托管 `frontend/dist` + `/api` 反代 3000；Windows portproxy `0.0.0.0:80 → ::1:80` 已存在 |
| 局域网连通 | Windows 侧 `http://192.168.73.33/` 返回 200 且标题 `Poker Playground`，`/api/health` 返回 `database: connected` |
| A1 浏览器交互 | 用 Chrome CDP 真机验证：大厅数据加载、21 点发牌→要牌→停牌→结算（玩家 17 vs 庄家 19）且战绩落库、跑得快发牌后 16 张手牌与座位状态正确；无页面报错 |

### 2026-11-19（后端业务补齐）

| 检查项 | 结果 |
|---|---|
| 后端 `npm run typecheck` / `lint` / `build` | 全部通过 |
| 后端单测 | `npm test` 先构建再跑，`backend/test/*.test.cjs` 共 16 条全部通过 |
| 前端 `npm run lint` / `typecheck` / `build` | 全部通过（Vite 产物已生成） |
| 21 点 API 冒烟 | 开局返回 `player-turn` 且暗牌数为 1；停牌得到结果；对结束后同一局再次要牌返回 409 |
| TypeORM 读库 | `GET /api/game-records` 返回 `persisted: true` 且出现新记录；`/stats?gameId=blackjack` 胜场正确 |
| 跑得快 API/服务 | 开局后电脑自动行动；模拟整局获胜，服务层触发 `game_record` 写入回调 |
| 接口文档 | `README.md` 接口表、架构与路线图已同步 |

### 2026-11-13（工程骨架）

| 检查项 | 结果 |
|---|---|
| 前后端 lint / typecheck / build | 全部通过 |
| `/api/health`、`/api/games`、各 `/rules`、`/api/game-records` | 均正常返回 |
| Vite 代理 `http://localhost:5173/api/health` | 200 |

**当时未验证**：浏览器内交互（无浏览器工具）、21 点对局逻辑（当时尚未实现，已于 2026-11-19 补齐）。

## 5. 如何运行

依赖**已全部安装**，无需再 `npm install`。

```bash
# 0. 数据库（WSL 还原后必须先跑）
bash /mnt/f/21QianYuanYuan/db/start-mysql.sh

# 1. 后端（线上方式；改代码后先 build）
cd backend && npm run build && setsid nohup npm run start:prod > /tmp/be.log 2>&1 < /dev/null &

# 2. 前端开发服务（可选，仅本地调试；局域网由 nginx 托管 dist）
cd frontend && setsid nohup npm run dev > /tmp/fe.log 2>&1 < /dev/null &

# 3. 停止
pkill -f "node dist/main.js"; pkill -f "vite"

# 3. 表结构还原（空库 → 建表）
cd backend && npm run db:migrate
```

局域网发布（nginx，已配置好，通常无需手动干预）：

```bash
# 前端代码改动后更新静态产物（nginx 无需 reload）
npm --prefix frontend run build

# nginx 运维
systemctl is-active nginx                  # 应为 active
sudo nginx -t                              # 校验配置
sudo systemctl reload nginx

# WSL 还原后站点只剩 default 时，从备份恢复：
sudo cp /mnt/f/21QianYuanYuan/backups/PakerPlayground-20261127-100034/nginx-paker-playground.conf /etc/nginx/sites-available/paker-playground
sudo ln -sf /etc/nginx/sites-available/paker-playground /etc/nginx/sites-enabled/paker-playground
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

交付前自检（缺一不可）：

```bash
npm run verify                          # lint + format:check + typecheck + build
npm --prefix backend run test:unit      # 38 条，含 6 条边界守卫
```

> 前端改动发布后浏览器需 `Ctrl+F5`；只 build 不刷新的旧页面很容易被误判为「改动没生效」。

### 已安装版本（实测）

| 侧 | 主要依赖 |
|---|---|
| 后端 | NestJS 12.5.0、Nest CLI 12.0.12、TypeORM 1.1.3、mysql2 3.24.6、TypeScript 6.0.3、ESLint 10.14.0、@types/node 26.6.6 |
| 前端 | React 19.3.1、Vite 8.3.8、TypeScript 6.0.3、Tailwind CSS 4.3.5、ESLint 10.14.0 |
| 运行环境 | WSL Ubuntu 26.04、Node 24.21.0、npm 12.0.2、MySQL 8.4.13（用户级实例，监听 `127.0.0.1:3306`，2026-12-03 由 8.4.11 升级） |

## 6. 环境限制（影响工作方式）

1. **`/mnt/f` 是 Windows 盘 9p 挂载**：`npm install` 单次 2–10 分钟；`nest build` 约 20–60 秒；Node 进程冷启动加载模块也可能耗时数十秒。属已知情况，不迁移目录。
2. **MySQL 是用户级实例**：不经 systemd 管理，`systemctl` 看不到它；启动只能靠 `db/start-mysql.sh`。`sudo` 需交互密码。
3. **前台长命令会被中断**：需要长时间运行的一律 `setsid nohup ... &` 脱离会话。
4. **同一目录严禁并发 `npm install` / 并发 `nest build`**：会互相破坏 `node_modules` / `dist`。

## 7. 已踩过的坑（不要重复）

| 现象 | 原因 | 处理方式 |
|---|---|---|
| `ESLINT`/`Cannot find module ...eslint-scope`、`semver`、`@typescript-eslint/*` 缺文件 | 并发 / 被中断的 `npm install` 留下残缺包 | `rm -rf node_modules/<该包>` 后重新 `npm install` |
| `tsconfig.json` 报 `TS1005: ']' expected` | 编辑时 JSON 结构被破坏 | 重写完整 tsconfig |
| `backend/src/` 下出现 `.js`/`.js.map` | tsconfig 损坏期间 `tsc` 用默认选项输出 | 删除这些产物；正常构建只写 `dist/` |
| `TS5107 / TS5101` 报 `moduleResolution=node10`、`baseUrl` 已废弃 | 装到 TypeScript 6.0.3 | 改用 `nodenext`，删除 `baseUrl` |
| `Access denied for user 'mysqlAdmin'@'localhost'` | 用户名大小写写错（`mySQLAdmin` / `mySqladmin`） | MySQL 用户名**大小写敏感**，必须是 `mysqlAdmin` |
| 迁移报「账号认证失败」 | `.env` 里 `DB_USER` 大小写不符 | 用 `mysql -u mysqlAdmin -p` 手工验证通过后再写回 `.env` |
| `SHOW DATABASES` 里只有 4 个系统库 | 3306 上是 systemd 的 mysql，不是 F 盘实例 | 跑 `db/start-mysql.sh`，脚本会校验 `@@datadir` |
| 迁移日志「当前库内表：、、」 | `information_schema` 返回列名是大写 `TABLE_NAME` | SQL 里写别名 `table_name AS table_name` |
| `npm error network read ETIMEDOUT` | 网络瞬时抖动 | 直接重试 |
| 局域网 `192.168.73.33` 打开是 nginx 默认页 | WSL 还原后 `sites-enabled` 只剩 `default`，`paker-playground` 站点丢失（11-26、12-02、12-03、12-04 各一次） | 从最近备份（`backups/PakerPlayground-20261204-095019/nginx-paker-playground.conf`）恢复并禁用 default，`sudo nginx -t && sudo systemctl reload nginx` |
| 改了前端代码、重新 build 后页面仍是旧样式 | 浏览器缓存了旧的 `index-*.js` | `Ctrl+F5` 强制刷新；构建产物带 hash，正常情况下 `index.html` 会自动指向新文件 |
| 后端源码改了但接口行为没变 | 线上跑的是 `node dist/main.js`，旧进程不会自动重载 | `npm --prefix backend run build` 后杀掉旧进程再 `start:prod`；`nest build` 期间 `dist` 会被清空，属正常现象 |
| 只改 UI 时误把整站改成浅色 | 把「背景高亮低饱和」理解成换主题 | UI 方向见第 16 节：**只改背景**，面板/卡牌风格保持不变；回退基准是 `backups/PakerPlayground-20261127-100034/project.tar.gz` |
| `npm run lint` 突然全红（`simple-import-sort` / `jsx-no-comment-textnodes`） | 升级 ESLint 打开了新规则，存量代码没跑自动修复 | `npm --prefix <pkg> run lint:fix`；`jsx-no-comment-textnodes` 需手工把文本节点 `//` 改成 `{'//'}` |
| `format:check` 全红但 `lint` 不报格式问题 | `eslint-config-prettier` 关闭了全部格式类 ESLint 规则 | 格式只能靠 `npm run format:check` 守护；`npm run verify` 已包含它 |
| 开了 `noUncheckedIndexedAccess` 后 `typecheck` 全红 | 只开了开关，索引访问/取末元素没有收窄 | 逐个显式判断 `undefined`（不要用 `!` 或 `as` 绕过，`no-unnecessary-type-assertion` 会拦） |
| 同一文件并行编辑后内容被截断 | 多个写操作同时改同一文件，后一个按旧内容覆盖 | 一次只改一个文件；改完用 `tsc` 与行数确认 |
| `.eslintcache` 出现在 `git status` | `eslint --cache` 的产物未忽略 | 已加入 `.gitignore` |

## 8. 待决策

1. **[已定] 玩家登录 / 用户体系** —— 首期不做。`player` 只存「本机玩家」占位记录，引入账号体系时再扩字段。
2. **[已定] 对局状态存放位置** —— 内存 Map，不落库、不引入 Redis。
3. **[待定] 是否提交首个 commit** —— 仓库已 `git init`（分支 `main`），源码处于 staged 状态，**仍无任何提交**（`git log` 为空）。
4. **[待定] `game_record` 归档策略** —— 数据量小时无需处理，延后。
5. **[暂缓] 跑得快「提示」按钮** —— 用户明确「以后再说」。要做须先在后端加 `/hint` 接口（返回可出的牌），前端只做高亮；规则判定不得放前端。
6. **[已定] 局域网发布方式** —— nginx（systemd）+ Windows portproxy，站点配置 `/etc/nginx/sites-available/paker-playground`，访问 `http://192.168.73.33`。
7. **[待验收] 新 21 点规则** —— 多回合双方抽牌、首回合加抽、一次弃牌重抽已实现；需要通过实际多局体验确认节奏和平衡性。
8. **[已定] UI 方向（2026-12-02 更新）** —— 页面保留黑紫深色赛博风，仅背景为高亮低饱和紫；白牌面 + 黄色 `♢` 牌背 + 竖排 Joker；游戏房间为紫色丝绒横桌，三人对手在左上/右上、两人对手在对面、我在下方；聚光灯暂不做。详见第 16 节。
9. **[待验收] 斗地主规则** —— 叫分、地主先出、飞机翅膀与电脑强度已实现；需要实际多局体验确认节奏和平衡性。
10. **[已定] 新玩法架构预置（2026-12-02）** —— 边界守卫测试、前端 API 按玩法分层、页面注册表已完成，新增玩法按 `docs/architecture.md` 3.1 执行即可，见第 15 节。
11. **[暂缓] nginx 站点配置纳入仓库** —— 用户明确暂不做；当前仍从 `/mnt/f/21QianYuanYuan/backups/PakerPlayground-20261127-100034/nginx-paker-playground.conf` 手工恢复。
12. **[待实测] 视觉验收** —— 本机无浏览器（Chromium 未安装），配色、牌桌质感、卡牌扇形均未经截图验证，以用户实际观感为准。
13. **[待定] CI / 提交钩子** —— 门禁目前只靠人工执行 `npm run verify`；仓库仍是 0 提交，暂未加 GitHub Actions 与 husky/lint-staged（加钩子前要先确认提交策略）。

## 9. 前端接入对局接口（2026-11-20 已完成）

> 以下为 2026-11-20 首版接入记录；21 点交互已于 2026-11-26 重构为多回合规则，最新见第 12 节。

按依赖顺序交付：

1. `frontend/src/api/client.ts`：补充共享类型（牌、快照、牌型、战绩）与 `startBlackjack` / `bonusDrawBlackjack` / `drawBlackjack` / `redrawBlackjack` / `startRunningFast` / `playRunningFast` / `passRunningFast` / `fetchGameStats` 等请求函数；`request` 支持 POST/JSON body，错误提示解析 Nest 的 `message`。
2. 21 点页面：开局、按快照渲染牌面、加抽、下一回合双方抽牌、弃牌重抽、重新开始、结果与剩余牌数展示。
3. 跑得快页面：三家座位（当前回合高亮）、手牌选牌、出牌/过牌、牌型展示、结果与重新开局；按 `currentSeat` 判断是否轮到本机。
   - 说明：后端未提供「提示」接口，且规则判定只在后端，前端不做自动选牌的提示逻辑。
4. 战绩区域：新增 `components/stats/GameStatsPanel.tsx`，读取 `GET /api/game-records/stats?gameId=...` 与 `GET /api/game-records`，对局结束后通过 refreshKey 刷新。

验收：前后端 `lint` / `typecheck` / `build` 全通过；经 Vite 代理真实冒烟 21 点开局→停牌→结算落库、跑得快开局→出牌成功、战绩统计与列表读库正确；浏览器内交互已用 Chrome CDP 真机验证（见第 4 节 2026-11-20 记录）。
剩余待办：路线图要求的 10 局狗粮测试、异常路径回归；「提示」按钮待后端先加 `/hint` 接口（见第 8 节）。

验收标准见 `plans/roadmap.md` 第二、三阶段。

## 10. 后端补齐记录（2026-11-19）

> 以下为 2026-11-19 当时实现；21 点规则已于 2026-11-26 改为多回合抽牌，最新实现见第 12 节。

| 项 | 交付内容 |
|---|---|
| 共用能力 | `common/cards/deck.ts`：牌堆定义、`createDeck`、`shuffle`；两个游戏共用 |
| 21 点 | `blackjack/rules.ts`（A 的 1/11、庄家 17 点、胜负）、`blackjack/game.ts`（发牌/要牌/停牌/快照脱敏）、service（内存 Map、非法操作拦截、TTL 清理）、controller 四个对局接口 |
| 跑得快 | `docs/running-fast-rules.md`；`running-fast/patterns.ts`（7 种牌型识别/比较/候选枚举）、`engine.ts`（16 张发牌、♦3 先出、过牌循环、贪心电脑）、service、controller 四个对局接口 |
| 对局记录 | `game-record.service.ts` 经 TypeORM `Repository<GameRecordEntity>` / `Repository<PlayerEntity>` 写 `game_record`、读列表与战绩统计；未配置数据库时降级为占位返回 |
| 接口 | 新增 8 个对局接口 + `GET /api/game-records/stats`；`README.md` 接口表已同步 |
| 单测 | `backend/test/*.test.cjs`，Node 原生 test runner，覆盖 16 条规则与异常路径；`npm test` 先构建再跑测试，`npm run test:unit` 只跑测试 |
| 验证 | 后端 `lint` / `typecheck` / `build` / 16 条单测均通过；真实 API 冒烟：21 点开局→停牌→重复要牌返回 409、`game_record` 与战绩统计读库成功；跑得快开局→出牌→完整一局胜利并触发写库回调。前端 lint / typecheck / build 通过 |
| 待办 | 前端接入（已于 2026-11-20 完成）、`game-record` 归档策略、路线图要求的 10 局狗粮测试 |

## 11. 前端对接速查（快照字段）

| 接口 | 关键返回字段 |
|---|---|
| `POST/GET /blackjack` 快照 | `id`、`phase`（`playing`/`finished`）、`round`、`playerCards`、`dealerCards`、`dealerHiddenCount`、`playerTotal`、`dealerTotal`、`canBonusDraw`、`canRedraw`、`outcome`（`win`/`lose`/`draw`/`null`）、`remainingCards`、`startedAt`、`finishedAt` |
| `POST/GET /running-fast` 快照 | `id`、`phase`（`playing`/`finished`）、`currentSeat`（0=本机）、`players[]`（`seat`/`cardCount`/`hand`，只有 seat 0 有 `hand`）、`lastPlay`、`winnerSeat`、`result`（`win`/`lose`/`null`）、`startedAt`、`finishedAt` |
| `POST/GET /doudizhu` 快照 | `id`、`phase`（`bidding`/`playing`/`finished`）、`currentSeat`、`landlordSeat`、`bottomCards`、`players[]`（`seat`/`cardCount`/`hand`/`bid`/`isLandlord`）、`lastPlay`、`lastPlaySeat`、`winnerSeat`、`result`（`win`/`lose`/`null`）、`startedAt`、`finishedAt` |
| 牌对象 | 21 点/跑得快：`id`（如 `A-spade`）、`rank`（`2`..`10`/`J`/`Q`/`K`/`A`）、`suit`（`spade`/`heart`/`diamond`/`club`）；斗地主额外有 `rank: 'small-joker' \| 'big-joker'`、`suit: 'joker'` |
| `GET /game-records` | `{ items: [{ id, gameId, result, playedAt }], total, persisted }` |
| `GET /game-records/stats?gameId=...` | `{ gameId, wins, losses, draws, total, persisted }` |

错误响应为 Nest 默认结构（如 409 `{ statusCode, message, error }`）。两个 `/rules` 的 `status` 现为 `playable`。

## 12. 2026-11-26 21 点重构与 UI 改版（当前实现）

### 12.1 21 点规则（已实现）

1. 玩家与电脑庄家对战。
2. 开局双方各发 1 张牌，牌堆剩 50 张。
3. 第一回合玩家可额外加抽 1 张，整局仅一次；加抽不增加回合数。
4. 从第二回合起，每次 `draw` 动作让玩家和庄家各抽 1 张，回合数 +1；没有停牌。
5. 任意一方超过 21 点立即结束：玩家爆牌判负，庄家爆牌判胜，双方同时爆牌平局。
6. 无人爆牌且牌堆不足 2 张时立即结束，按点数比较；更接近 21 点者胜，相同平局。
7. 弃牌重抽每局一次：清空玩家当前手牌，重新抽 1 张；不增加回合数。
8. 结束后写入 `game_record`，`detail` 保存回合数、双方点数和牌 ID。

### 12.2 后端实现

- 契约：`backend/src/common/contracts/blackjack.ts` — `phase: 'playing' | 'finished'`，新增 `round`、`canBonusDraw`、`canRedraw`；`dealerHiddenCount` 保留但恒为 0。
- 规则：`backend/src/blackjack/rules.ts` — 保留 A 的 1/11 计算和 `compareHands`，删除旧的黑杰克/庄家 17 点逻辑。
- 状态机：`backend/src/blackjack/game.ts` — `createGame`、`bonusDraw`、`nextRound`、`redraw`、`toSnapshot`。
- 服务：`backend/src/blackjack/blackjack.service.ts` — 新规则说明、`bonusDraw` / `nextRound` / `redraw`、结束落库、30 分钟 TTL。
- 控制器：`backend/src/blackjack/blackjack.controller.ts` — `bonus-draw`、`draw`、`redraw` 三个动作接口。
- 单测：`backend/test/blackjack.test.cjs` — 12 条 21 点用例，覆盖加抽、双方抽牌、爆牌、双方爆牌、牌堆耗尽、弃牌重抽和结束拦截。

### 12.3 前端实现

- `frontend/src/api/client.ts` — 同步新快照类型，新增 `bonusDrawBlackjack` / `drawBlackjack` / `redrawBlackjack`。
- `frontend/src/games/blackjack/BlackjackPage.tsx` — 显示回合数、加抽按钮、下一回合抽牌、弃牌重抽、当前牌堆和规则说明；删除停牌按钮。
- `frontend/src/components/cards/PlayingCard.tsx` — 深紫牌面 + 黄绿描边/扫描线；牌背深紫 + 黄绿斜纹。
- `frontend/src/components/ui/NeonPanel.tsx` — 新增 `surface="table"`，用于更亮的庄家区/玩家区/手牌区。
- `frontend/src/components/layout/GameLayout.tsx` — 游戏页台面提亮，加入紫蓝柔光。
- `frontend/src/components/lobby/GameCard.tsx` — 卡牌预览改为一大一小、一正一反、前后错落。
- `frontend/src/App.tsx` — 大厅保留黑紫蓝风格，所有页面技术文案已改为玩家用语。

### 12.4 当前验证

- `npm --prefix backend run lint` / `typecheck` / `build`：通过。
- `npm --prefix backend run test:unit`：**20 条通过，0 失败**。
- `npm --prefix frontend run lint` / `typecheck` / `build`：通过。
- 真实 API：开局返回 `round:1`、双方各 1 张、`canBonusDraw:true`、`canRedraw:true`；加抽、下一回合、弃牌重抽均正常；完整对局结束后 `game_record` 有记录。
- 局域网：`http://192.168.73.33/` 返回 200，`/api/health` 为 `connected`。

### 12.5 仍需确认

- 当前“双方同时爆牌按平局”和“牌堆不足 2 张直接按点数结算”是实现时确定的规则；如果用户想要其他处理方式，需要同步修改 `rules.ts`、`game.ts`、单测和规则接口文案。
- 当前没有“主动停牌”，这是按用户“之后每回合都要抽牌”的要求实现；若后续改成可选停牌，需要重新设计状态机。

## 13. 2026-11-27 斗地主接入（当前实现）

### 13.1 规则

1. 三人局：seat 0 本机，seat 1/2 电脑；54 张牌含大小王，每人 17 张，底牌 3 张。
2. 叫分从随机座位开始，每人一次，必须高于当前最高分；叫到 3 分立即成为地主，三人叫完取最高分者。
3. 三家都不叫时本机以 1 分成为地主，避免无限流局。
4. 地主获得底牌（20 张）并先出；地主出完地主胜，任一农民出完农民方胜。
5. 牌型：单张、对子、三张、三带一、三带二、顺子（≥5）、连对（≥3 对）、飞机（≥2 组）、飞机带单、飞机带对、炸弹、王炸。
6. 顺子/连对/飞机主体不含 2 与大小王；炸弹压非炸弹，王炸最大；同类型同长度比主点数。
7. 连续两家过牌后，最后出牌者重新自由出牌。
8. 电脑：叫分按王/2/A/炸弹数量启发式；出牌贪心，能压则选最弱一手，否则过牌；自由出牌优先最小单/对/三张。

### 13.2 后端实现

- 契约：`backend/src/common/contracts/doudizhu.ts` — 54 张牌类型、牌型、叫分项、三家快照、对局快照。
- 牌堆：`backend/src/doudizhu/deck.ts` — 54 张牌与斗地主点数（3 < … < A < 2 < 小王 < 大王）。
- 牌型：`backend/src/doudizhu/patterns.ts` — 识别、比较、候选取牌。
- 状态机：`backend/src/doudizhu/engine.ts` — 发牌、叫分、底牌、出牌、过牌、电脑推进、快照、胜负换算。
- 服务：`backend/src/doudizhu/doudizhu.service.ts` — 内存 Map、30 分钟 TTL、阶段校验、落库。
- 控制器：`backend/src/doudizhu/doudizhu.controller.ts` — rules / start / get / bid / play / pass。
- 单测：`backend/test/doudizhu.test.cjs` — 12 条，覆盖牌型、比较、叫分、地主归属、过牌、炸弹/王炸、结束拦截、电脑推进。

### 13.3 前端实现

- `frontend/src/api/client.ts` — 斗地主类型与 `startDoudizhu` / `getDoudizhu` / `bidDoudizhu` / `playDoudizhu` / `passDoudizhu`。
- `frontend/src/games/doudizhu/DoudizhuPage.tsx` — 叫分、底牌、两家电脑座位、出牌区、手牌选中、规则与战绩。
- `frontend/src/components/cards/PlayingCard.tsx` — 支持 `joker` 花色，显示小王/大王。
- `frontend/src/components/lobby/GameCard.tsx` — 斗地主卡片王炸预览。
- `frontend/src/App.tsx` — 视图切换加入 `doudizhu`，文案改三玩法。

### 13.4 当前验证

- 后端 `lint` / `typecheck` / `build` 通过；`test:unit` **32 条通过**。
- 前端 `lint` / `typecheck` / `build` 通过。
- 真实 API：开局 → 叫 3 分 → 地主获得底牌（20/17/17）→ 出牌后电脑自动行动 → 查询正常。
- 局域网：`http://192.168.73.33/` 返回 200，`/api/games` 含三款游戏，`/api/health` connected。

### 13.5 仍需确认

- 斗地主尚未做浏览器内实际多局体验；叫分节奏、电脑强度、飞机翅膀规则需要试玩确认。
- 首期不支持四带二、癞子、明牌加倍；如需要要同步 `patterns.ts`、`engine.ts`、单测与规则文档。
- 暂不做提示按钮（与跑得快一致，需后端先加 `/hint` 接口）。

## 14. 2026-11-27 大厅紫调渐变改版（历史记录，已被第 16 节取代）

### 14.1 目标

- 参考「崩坏星穹铁道·货币战争」的由浅到深渐变，做出深紫 → 近黑紫的多层柔光背景。
- 仅改大厅；21 点、跑得快、斗地主页面保持原黑紫蓝赛博风。
- 黄绿赛博描边与冷蓝高光保留但弱化，只做小面积点缀。

### 14.2 实现

- 新增 `frontend/src/components/lobby/LobbyBackdrop.tsx`：
  - `fixed inset-0 -z-10 pointer-events-none`，不参与布局、不拦截交互。
  - 基础线性渐变 `#1E1048 → #150B30 → #0B0718 → #070612`。
  - 左上、右上、底部三层低透明 radial 柔光 + 底部压暗 + 细星点。
  - 两处光晕用 `animate-pulse` + `[animation-duration:9s/11s]` 做轻微呼吸，`motion-safe` 下生效。
- `frontend/src/App.tsx`：仅 `view === 'lobby'` 分支挂载 `LobbyBackdrop`，内容包 `relative z-10`；hero 面板 `tone="purple"`，标题强调色与状态标签改紫/灰。
- `frontend/src/components/lobby/GameCard.tsx`：副标题、悬停描边、顶部高光、径向光晕从冷蓝改低饱和紫；黄绿牌面预览保留。
- **未修改**：`index.css` 全局 `body` 背景、`PlayingCard`、`NeonPanel` / `NeonButton` / `StatusChip` 的公共 tone 映射、任何游戏页。

### 14.3 验证

- 前端 `lint` / `typecheck` / `build` 通过。
- 新产物：`frontend/dist/assets/index-DB6JQpeU.js`（262 KB）、`index-mvOF9Dc5.css`（55 KB）。
- 局域网 `http://192.168.73.33/` 返回 200，新 JS 资源返回 200；游戏页视觉未变。

### 14.4 说明

- 该版本为用户确认满意的大厅 UI 基准版；后续 UI 迭代可从本轮 F 盘备份回退。
- 呼吸动效尊重 `prefers-reduced-motion`：仅 `motion-safe` 下启用。

## 15. 2026-12-02 为「后续新增玩法」做的架构预置

> 背景：确认「加 UNO 这类新玩法不能影响已有三款」这一目标在代码层面是否成立。结论是能成立，但原来的边界保护是**手工枚举**的，新增模块不会被自动覆盖。本轮只补基础设施，未改任何游戏规则。

### 15.1 新增自动边界守卫

- 新文件 `backend/test/boundaries.test.cjs`（6 条断言，`npm run test:boundary`，也在 `npm test` 内）：
  1. `src/*/` 下**自动发现**所有游戏目录（排除 `common`、`game-record`），断言彼此无 import。
  2. `common/` 不得依赖任何游戏模块或 `game-record`。
  3. `game-record/` 不得依赖具体玩法。
  4. 每个游戏目录都登记在 `GAME_CATALOG`、注册在 `app.module.ts`、存在 `*.module.ts`；反向也校验目录不缺失。
  5. 每个玩法都有 `frontend/src/games/<id>/`，且页面之间无互相 import。
  6. 前端 `src/` 不得出现指向 `backend/` 的 import。
- 已用临时违规文件实测：跨游戏 import、漏登记、前端跨页面、前端引后端四类问题均能报错后清理。
- 由于是自动发现目录，新增玩法**无需改动该文件**；前后端 ESLint 的跨玩法规则也改为由 `GAME_IDS` 数组自动生成（新增玩法只需在数组里加一个名字），编辑器提示与守卫测试口径一致。

### 15.2 前端 API 按玩法拆分

- 原 `src/api/client.ts`（301 行，三玩法 + 平台接口混在一起）拆为：
  - `api/http.ts`（`request` / `ApiError`）、`api/types.ts`（共享契约类型，含 `GameId`）、`api/platform.ts`（health / games / rules / 战绩）。
  - `api/blackjack.ts`、`api/running-fast.ts`、`api/doudizhu.ts` 各持自己玩法类型与请求函数。
  - `api/index.ts` 作为统一出口，页面 import 路径由 `api/client` 改为 `api`。
- 新增玩法 = 新建 `api/<game>.ts` + 在 `index.ts` 追加一行。

### 15.3 前端页面注册表

- 新增 `src/games/registry.ts`：`GAME_PAGES: Record<GameId, ComponentType<{ onBack }>>`。
- `App.tsx` 删除三条 `view === 'xxx' && <XxxPage/>` 与三个页面 import，改为查表渲染。
- 因为类型是 `Record<GameId, ...>`，**新增 `GameId` 却忘了登记页面会直接编译失败**，避免「大厅有入口、点进去空白」。

### 15.4 文档

- `docs/architecture.md` 第 3 节补了「3.1 新增玩法的完整步骤」（后端 9 步 + 前端 5 步），并说明两层边界校验的分工；原文只写 4 步，照做会漏类型与前端装配。

## 16. 2026-12-02 UI 调整（当前实现，取代第 14 节）

> 用户反馈原站点太暗。第一次实现把整站改成了浅色，用户明确指出**只改背景**、页面仍要原来的黑紫深色版；同时纠正牌背菱形必须是 `♢` 字形，聚光灯暂不做。

### 16.1 只改背景

- 从 11-27 备份 `backups/PakerPlayground-20261127-100034/project.tar.gz` 恢复了 `index.css`、`NeonPanel`、`NeonButton`、`StatusChip`、`GameCard`、`GameStatsPanel`、三个页面与 `App.tsx` 的深色主题；再恢复分层后的 `api` 导入路径与 `GAME_PAGES` 注册表。
- 仅改两处背景：`index.css` 的 `body` 与 `LobbyBackdrop` 改为高亮低饱和紫渐变（**最终色值与方向见 16.4，中间迭代过程不再保留**）。
- 直接落在浅色背景上的少量文字（大厅游戏区标题/计数、页脚、游戏页标题与副标题）单独用深色，深色面板内部文字保持不变。

### 16.2 卡牌

- `PlayingCard`：白色牌面、角标 + 中央花色、大小王竖排「Joker」保持不变（用户确认过的设计）。
- `CardBack`：白底无花纹，正中央仅一个黄色 **`♢`** 字形（此前误用旋转方块，已纠正）。

### 16.3 游戏房间牌桌

- `GameLayout`：所有游戏房间统一为**紫色丝绒横向长方桌**（深紫径向渐变 + 细纹理 + 黄色内描边 + 金色边框）。
- 三人玩法（跑得快 / 斗地主）：两名对手的座位/出牌区在**左上、右上**（`SeatPanel`，左对齐 / 右对齐），中央是公共出牌区，下方是「我 · 选牌出牌」；斗地主中最后出牌者的座位内还会显示刚打出的牌。
- 两人玩法（21 点）：庄家出牌区在**正对面（上方居中）**，玩家在**下方居中**，中间以「桌面中央」分隔。
- `SeatPanel` 只保留行动者的描边/角标，**未做聚光灯**（按用户要求暂缓）。

### 16.4 进一步精修（同一天）

- 牌桌改为雀魂麻将桌的质感：暗木金边 + 紫色绒面高光 + 桌面中央圆形纹章 + 四角金色菱形点缀；仍是**横向长方形 + 欢乐斗地主式平面视角**，不是 3D。
- 大厅玩法卡片的卡牌预览改为等距错位、倾角递增的整齐扇形；去掉卡片底下那圈黑色框。
- 大厅顶部大字改为紫色的「接入牌局」（此前曾删除，按用户要求加回），保留小标题与说明文字；主视觉卡牌也改为统一扇形。
- 背景渐变改为**沿鼠标滚轮滚动方向铺满整页**：`body` 用 `background-attachment: scroll` + `linear-gradient(180deg, #c5b5e0 → #8e7bb6)`，顶部浅紫、底部深紫；删除左右两侧的径向高光，只保留顶部居中柔光。`LobbyBackdrop` 从 `fixed` 改为 `absolute inset-0`（父级 `main` 加 `relative`），同样只做纵向渐变，随文档滚动。最浅色调深一档，接近星穹铁道「货币战争」的亮紫低饱和质感。

### 16.5 验证

- 前端 `lint` / `typecheck` / `build` 通过；最终产物 `dist/assets/index-C6pyn1hA.js` + `index-c5sPxbnA.css` 已由 nginx 发布，`http://192.168.73.33` 首页与新 JS/CSS 返回 200。
- 后端边界守卫 6/6、`/api/health` 为 `connected`。
- 本机无可用浏览器，无法截图验收；视觉细节以用户实测反馈为准。

## 17. 2026-12-03 UI 二次迭代 + ESLint 类型感知升级（当前实现）

### 17.1 背景与配色

- 背景：`index.css` 的 `body` 与 `LobbyBackdrop` 统一为**三色等距纵向渐变**：顶部 `#5A50B4`（0%）、中间 `#312E6B`（50%）、底部 `#121020`（100%）。仅有 Y 轴变化，无径向光晕、星点、网格等 X 轴变化。
- 卡片底色：大厅「接入牌局」面板、三张玩法卡片、「轻松开局」面板统一为纯色 `#1A1B2F`。`NeonPanel` 新增 `surface="solid"` 变体，仅这三类面板使用，游戏页其他面板不受影响。
- 金色强调：卡片玩法名、英文副标题、人数提示胶囊文字为 `#F5C451`；`NeonButton` 新增 `gold` 变体（`#FFE7A3 → #FFD86B → #F5C451`，无暗色中段），大厅「选择玩法」与卡片「进入游戏」使用该变体。
- 游戏页标题改为金色 `#F5C451`，副标题与页脚改浅色，适配深色背景。

### 17.2 三款游戏统一环绕式牌桌

- 斗地主 / 跑得快：左上电脑 A、右上电脑 B、中央 `min-h-[300px]` 出牌区、底部「我的手牌」通栏；斗地主底牌放在中央区顶部。
- 21 点：庄家面板居中在上，中间为带虚线边框的「桌面中央」留白区（显示当前回合），我的手牌在底部。
- 三款游戏的「玩法规则 / 战绩统计」都移到牌桌下方，牌桌内只保留对局内容。
- 实现上只改 `games/*/*.tsx` 与共用 `GameLayout.tsx`（标题/副标题配色），未改任何规则与接口。

### 17.3 ESLint 升级（两端配置重写）

后端 `backend/eslint.config.mjs`、前端 `frontend/eslint.config.js` 在保留原有边界规则（`no-restricted-imports`，由 `GAME_IDS` 生成）的基础上，新增四类规则：

| 类别 | 规则 |
|---|---|
| 类型感知 | `tseslint.configs.recommendedTypeChecked` + `parserOptions.projectService`（只覆盖 `src`）；含 `no-floating-promises`、`no-misused-promises`、`await-thenable`、`no-unnecessary-type-assertion`、`no-unsafe-*` |
| 代码卫生 | `no-var`、`prefer-const`、`eqeqeq`（允许 `== null`）、`no-param-reassign`、`no-return-await`、`no-throw-literal`、`no-console`、`no-explicit-any`（前端本次补上）、`consistent-type-imports`、`consistent-type-definitions: interface` |
| 结构约束 | `naming-convention`（类/接口/类型别名/枚举 PascalCase；前端函数允许 camelCase/PascalCase）、`max-lines` 450（跳过空行与注释）、`complexity` 20、`max-depth` 5 |
| 项目不变量 | `no-restricted-syntax` 禁止 `synchronize: true`；`no-restricted-properties` 限制 `process.env` 只能出现在 `main.ts` / `common/config` / `common/database` / `common/health`；前端禁止 `dangerouslySetInnerHTML` |

例外与豁免（都有注释说明）：

- `src/**/patterns.ts` 的 `complexity` 放宽到 30（牌型识别/枚举天然多分支）。
- 前端 `complexity` / `max-depth` 只作用于 `.ts`；JSX 条件渲染会被 cyclomatic 复杂度重复计数，页面改由 `max-lines` 兜底。
- `test/**/*.cjs` 允许 `require()`，并新增 Node globals；后端 `lint` 脚本已从 `src/**/*.ts` 扩展为同时检查 `test/**/*.cjs`。

升级后顺带清理的代码：

- 删除 18 处 `no-unnecessary-type-assertion` 命中的冗余类型断言（自动修复）。
- `common/database/migrate.ts` 的 4 处 `query(...) as T[]` 改为 `query<T[]>(...)` 泛型写法。
- `doudizhu/deck.ts` 删除修复后不再使用的 `CardRank` 类型导入。
- 前端 `api/http.ts` 的 `import.meta.env` 改用显式类型断言，消除类型感知下的 `any` 赋值。

### 17.4 本次验证

- 后端 `lint`（含 `test/**/*.cjs`）/ `typecheck` / `build` 通过；`test:unit` **38 条全部通过**（12 + 8 + 12 + 6 边界）。
- 前端 `lint` / `typecheck` / `build` 通过；产物 `dist/assets/index-CyYIRaVA.js` + `index-AO9GbL8w.css`，已由 nginx 发布。
- 局域网 `http://192.168.73.33/` 返回 200，`/api/health` 为 `database: connected`；三款游戏 `POST /api/{blackjack,running-fast,doudizhu}/games` 均返回 201。
- **12-03 nginx 站点配置第三次丢失**（`sites-enabled` 只剩 `default`），已从 `backups/PakerPlayground-20261202-114219/nginx-paker-playground.conf` 恢复并 reload。
- 本机仍无浏览器，无法截图验收；新配色与牌桌效果以用户实测为准。

### 17.5 2026-12-04 ESLint 第二轮（本节取代旧版「仍待处理」）

上一版 17.5 列的四项已全部实施：

1. **格式化（已做）**：两端接入 `eslint-config-prettier` 并放在配置末尾，关闭全部格式类 ESLint 规则；后端新增 `backend/.prettierrc.json`，两端各有 `format` / `format:check` 脚本。根 `package.json` 新增 `format:check` 与 `verify`（`lint → format:check → typecheck → build`），交付自检从「三条命令」改为「四条命令或一条 `npm run verify`」。
2. **React / a11y（已做）**：前端启用 `eslint-plugin-react`（flat recommended + `jsx-runtime`）、`eslint-plugin-jsx-a11y` recommended、`react-hooks` recommended、`react-refresh`；`react/prop-types` 关闭（类型由 TS 保证）。
3. **TypeScript 严格度（已做）**：两端 `tsconfig.json` 开启 `noUncheckedIndexedAccess`；后端同时补 `noImplicitOverride`、`noFallthroughCasesInSwitch`。
4. **导入排序（已做）**：两端启用 `simple-import-sort` 的 `imports` / `exports`，均为 `error`。

同时修掉的存量问题：

- 升级后 `npm run lint` 全红：后端 27 个文件 `simple-import-sort` 报错（`--fix` 一次修完）；前端 9 处排序 + 1 处 `react/jsx-no-comment-textnodes`（`App.tsx` 里 `POKER//PLAYGROUND` 的 `//` 文本节点，改为 `{'//'}` 表达式容器）。
- `format:check` 全红：后端 17 个、前端 14 个文件不符合 prettier 规则（`prettier --write` 修正）；此后格式由 `format:check` 守护，`npm run lint` 不再报告格式问题。
- `.eslintcache` 之前未忽略，`--cache` 会在仓库根留下未跟踪文件，已补进 `.gitignore`。
- `noUncheckedIndexedAccess` 只开了开关、代码没跟上，`typecheck` 曾全红：后端 22 处（`common/cards/deck.ts` 洗牌交换、`running-fast/patterns.ts` 与 `doudizhu/patterns.ts` 的下标访问/取末元素），前端 1 处（`DoudizhuPage.tsx` 的 `SEAT_NAMES[seat]`）。已用显式 `undefined` 收窄、`flatMap(slice(0, 1))`、`seatName()` 兜底等等价改法修完，**未改任何规则行为**。
- 两端 `lint` / `format:check` / `typecheck` / `build` 均已复跑通过（12-04）。

仍未做：

- **CI**：无 GitHub Actions，门禁仍靠人工执行 `npm run verify`。
- **提交钩子**：无 husky / lint-staged，提交前不会自动跑 lint 与 format。
- **Prettier 配置重复**：根 `.prettierrc.json` 与 `backend/.prettierrc.json` 各一份（内容等价，前端回落根配置），后续可合并为单份。
