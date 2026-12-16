# Poker Playground

可扩展的扑克游戏集合。前端 Vite + React + Tailwind CSS，后端 NestJS + TypeScript，数据库 MySQL。

首期实现 **21 点**、**跑得快**与**斗地主**，后续按同一模块模式继续增加玩法。

## 当前状态

**第一阶段（工程骨架）已完成**；后端 21 点与跑得快规则、对局状态、接口、TypeORM 战绩读写均已完成并通过规则单测。
**前端已接入对局接口**：21 点支持多回合抽牌、首回合加抽和弃牌重抽，跑得快可选牌/出牌/过牌，斗地主可叫分抢地主并出牌，战绩面板读取真实对局记录。

## 目录结构

```text
PakerPlayground/
├── frontend/                  # Vite + React + Tailwind CSS
│   └── src/
│       ├── api/               # REST 客户端与共享类型
│       ├── components/
│       │   ├── cards/         # 扑克牌公共组件
│       │   ├── layout/        # 页面外壳
│       │   ├── lobby/         # 大厅卡片
│       │   └── stats/         # 战绩面板
│       ├── games/
│       │   ├── blackjack/     # 21 点界面
│       │   ├── doudizhu/      # 斗地主界面
│       │   └── running-fast/  # 跑得快界面
│       ├── App.tsx
│       └── main.tsx
├── backend/                   # NestJS
│   └── src/
│       ├── common/
│       │   ├── cards/         # 两款游戏共用的牌堆与洗牌
│       │   ├── config/        # .env 加载
│       │   ├── database/      # TypeORM 接入（未配置时自动跳过）
│       │   ├── game-catalog/  # 游戏目录与公共契约
│       │   └── health/        # 健康检查
│       ├── blackjack/         # 21 点业务模块
│       ├── doudizhu/          # 斗地主业务模块
│       ├── running-fast/      # 跑得快业务模块
│       ├── game-record/       # 对局记录模块
│       ├── app.module.ts
│       └── main.ts
├── docs/                      # 架构与数据库设计
├── plans/                     # 阶段计划
├── AGENTS.md                  # AI 协作约定
└── README.md
```

## 环境要求

- Node.js ≥ 20（当前验证版本 24.21.0）
- npm ≥ 10
- MySQL 8.x（可选，未配置时后端仍可启动）

## 快速开始

### 1. 安装依赖

```bash
npm run install:all
# 或分别执行
npm --prefix backend install
npm --prefix frontend install
```

### 2. 配置数据库（可选）

复制并编辑 `backend/.env`：

```bash
cp backend/.env.example backend/.env
```

填写 `DB_USER` 与 `DB_PASSWORD`。**五项 `DB_*` 全部填写后** TypeORM 才会启动；
留空时后端照常运行，`GET /api/health` 返回 `database: "not-configured"`。

首次使用需先建库：

```sql
CREATE DATABASE card DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

再创建表结构（幂等，重复执行只跳过已执行的迁移）：

```bash
npm --prefix backend run db:migrate
```

### 3. 启动开发环境

两个终端分别执行：

```bash
npm run dev:backend    # http://localhost:3000/api
npm run dev:frontend   # http://localhost:5173
```

前端通过 Vite 代理把 `/api` 转发到 `http://localhost:3000`，无需处理跨域。

### 4. 局域网发布（nginx）

已配置 nginx 站点，局域网访问 `http://192.168.73.33`（2026-11-27 实测：首页 200，`/api/health` 为 `database: connected`，三款游戏目录正常）：

```text
nginx :80  →  静态页面 frontend/dist
           →  /api 反代到 127.0.0.1:3000
```

- 站点配置：`/etc/nginx/sites-available/paker-playground`（已启用，默认站点已停用）
- 前端产物：`npm --prefix frontend run build` 生成到 `frontend/dist`
- 后端需保持运行（3000 端口）
- WSL2 为 NAT 模式，依赖 Windows 端口转发 `0.0.0.0:80 → ::1:80`（`netsh interface portproxy` 已配置；若局域网无法访问，检查该规则与 Windows 防火墙的 80 端口入站）
- 代码改动后需重新 `npm --prefix frontend run build` 更新静态产物，nginx 无需 reload

## 可用接口

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/health` | 服务与数据库连通状态 |
| GET | `/api/games` | 游戏大厅目录 |
| GET | `/api/blackjack/rules` | 21 点规则说明 |
| POST | `/api/blackjack/games` | 新开一局 21 点 |
| GET | `/api/blackjack/games/:id` | 查询 21 点对局状态 |
| POST | `/api/blackjack/games/:id/bonus-draw` | 第一回合额外加抽一张（每局一次） |
| POST | `/api/blackjack/games/:id/draw` | 进入下一回合，双方各抽一张 |
| POST | `/api/blackjack/games/:id/redraw` | 弃牌重抽（每局一次） |
| GET | `/api/running-fast/rules` | 跑得快规则说明 |
| POST | `/api/running-fast/games` | 新开一局跑得快 |
| GET | `/api/running-fast/games/:id` | 查询跑得快对局状态 |
| POST | `/api/running-fast/games/:id/play` | 出牌，body `{ "cardIds": ["A-spade"] }` |
| POST | `/api/running-fast/games/:id/pass` | 过牌 |
| GET | `/api/doudizhu/rules` | 斗地主规则说明 |
| POST | `/api/doudizhu/games` | 新开一局斗地主 |
| GET | `/api/doudizhu/games/:id` | 查询斗地主对局状态 |
| POST | `/api/doudizhu/games/:id/bid` | 叫分，body `{ "score": 0 \| 1 \| 2 \| 3 }` |
| POST | `/api/doudizhu/games/:id/play` | 出牌，body `{ "cardIds": ["A-spade", ...] }` |
| POST | `/api/doudizhu/games/:id/pass` | 过牌 |
| GET | `/api/game-records` | 最近对局记录（读库） |
| GET | `/api/game-records/stats?gameId=blackjack` | 本机玩家战绩统计 |

> 三个 `/rules` 接口都会返回 `displayOrder`（`ranks` / `suits`），供前端展示排序使用，不参与规则判定。

## 常用命令

```bash
npm run lint         # 前后端 ESLint（不含格式，格式由 prettier 负责）
npm run format:check # 前后端 prettier 格式校验
npm run typecheck    # 前后端 TypeScript 类型检查
npm run build        # 前后端构建
npm run verify       # 一键：lint + format:check + typecheck + build
npm test             # 后端单测（规则 + 不变量 + 架构守卫，先构建再运行）
```

## 测试与门禁

```bash
npm --prefix backend run test:e2e   # 接口级 E2E（不依赖数据库）
./scripts/ci.sh                     # 一键全链路，日志写 .ci-logs/
./scripts/install-hooks.sh          # 安装 pre-commit / pre-push 钩子
```

- 分层与覆盖矩阵见 [docs/test-plan.md](docs/test-plan.md)，结果与缺陷记录见 [docs/test-report.md](docs/test-report.md)。
- 规则判定只在后端；前端复制判定逻辑、生产代码出现 `NODE_ENV` 分支、或出现第二处应用装配，都会被 `backend/test/boundaries.test.cjs` 拦下。

## 文档

- [docs/status.md](docs/status.md) — **项目现状快照（新会话先读这个）**
- [docs/test-plan.md](docs/test-plan.md) — 测试计划：分层、矩阵、不测项
- [docs/test-report.md](docs/test-report.md) — 测试报告：结果、缺陷、信任边界
- [docs/ui-checklist.md](docs/ui-checklist.md) — UI 人工走查清单（本机无浏览器时的替代证据）
- [docs/architecture.md](docs/architecture.md) — 架构与模块划分
- [docs/database.md](docs/database.md) — 数据库设计（已实施）
- [docs/running-fast-rules.md](docs/running-fast-rules.md) — 跑得快规则（已实施）
- [docs/doudizhu-rules.md](docs/doudizhu-rules.md) — 斗地主规则（已实施）
- [plans/roadmap.md](plans/roadmap.md) — 阶段计划
- [AGENTS.md](AGENTS.md) — AI 协作约定与上下文恢复入口
