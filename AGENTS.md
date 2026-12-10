# AGENTS.md

面向在本仓库工作的 AI 助手与人类协作者。

**新会话恢复顺序**：本文件 → [`docs/status.md`](docs/status.md)（项目现状快照：已交付什么、验证结果、踩过的坑、待决策）→ `docs/architecture.md` → `plans/roadmap.md`。

## 1. 项目事实（已确认，不要擅自更改）

- 技术栈：前端 Vite 8 + React 19 + TypeScript 6 + Tailwind CSS v4；后端 NestJS 12 + TypeScript 6；数据库 MySQL 8.x + TypeORM 1.1。
- 后端 `tsconfig` 使用 `module`/`moduleResolution` = `nodenext`（TS 6 已废弃 `node`/`node10` 与 `baseUrl`，不要改回去）。
- 通信方式：REST，后端全局前缀 `/api`，默认端口 3000；前端开发端口 5173，通过 Vite 代理转发 `/api`。
- 仓库根目录 `/mnt/f/21QianYuanYuan/PakerPlayground` 即项目根，`frontend/` 与 `backend/` 为两个**独立**的 npm 包（非 workspace）。
- 当前阶段：三款玩法（21 点、跑得快、斗地主）后端规则与前端对局均已交付，已通过 nginx 发布到局域网 `http://192.168.73.33`；2026-12-02 完成架构预置（边界守卫测试、前端 API 分层、页面注册表）；2026-12-03 完成 UI 二次迭代（三色纵向渐变背景、`#1A1B2F` 深色卡片、金色强调/按钮、三款游戏统一环绕式牌桌）并把 ESLint 升级为类型感知；2026-12-04 完成 ESLint 第二轮（prettier 门禁、React/a11y、`simple-import-sort`、`noUncheckedIndexedAccess`），门禁收敛为 `npm run verify`。剩余：斗地主/跑得快真人体验、视觉验收、CI 与提交钩子；仓库仍为 0 提交。详见 `docs/status.md` 第 0、15、16、17 节；最近还原点 `backups/PakerPlayground-20261204-095019`（12-04 09:50，含源码包、`card-full.sql`、nginx 配置与 `RESTORE.md`），更早的 `PakerPlayground-20261203-145932` 仍保留。
- 数据库：库名 `card`，MySQL 8.4 用户级实例，数据目录 `/mnt/f/21QianYuanYuan/db/mysqldata`（F 盘，WSL 还原后仍在），启动脚本 `db/start-mysql.sh`。
- 表结构只由迁移脚本改动（`cd backend && npm run db:migrate`），**不要**开 `DB_SYNCHRONIZE`、不要手写建表 SQL。
- 数据库账号密码由人类填写在 `backend/.env`，**不要**把真实凭据写进任何被提交的文件。

## 2. 常用命令

```bash
npm run install:all   # 安装前后端依赖
npm run dev:backend   # 启动后端（watch）
npm run dev:frontend  # 启动前端
npm run lint          # 前后端 ESLint
npm run format:check  # 前后端 prettier 格式校验
npm run typecheck     # 前后端类型检查
npm run build         # 前后端构建
npm run verify        # 一键跑 lint + format:check + typecheck + build
npm --prefix backend run lint:fix    # 自动修复 lint（前端把 backend 换成 frontend）
npm test              # 后端规则单测（先构建再运行）
npm --prefix backend run db:migrate   # 建表/升级表结构（幂等，须在 backend 下执行）
```

单个包内操作使用 `npm --prefix backend run <script>` 或 `npm --prefix frontend run <script>`。

## 3. 分层与边界

- 游戏规则判定**只在后端**。前端不得实现胜负判断，不得复制后端规则常量。
- 每个游戏一个模块：`backend/src/<game>/`。游戏之间**不得**互相 import 业务实现。
- 跨模块共享通过 `backend/src/common/contracts/` 的显式契约和 `common/` 下的类型、常量、工具；`game-record` 是显式可依赖的基础设施模块。
- 依赖边界由 `backend/test/boundaries.test.cjs`（`npm test` 内含，自动发现游戏目录）权威校验，前后端 ESLint `no-restricted-imports` 提供编辑器内提示；新增玩法时不得绕过。
- 两端 ESLint 均为**类型感知**配置（`projectService` + `recommendedTypeChecked`），后端 `npm run lint` 同时检查 `test/**/*.cjs`；首次运行会慢一些（9p 上约 1–2 分钟），属正常。
- 格式由 prettier 统一（`eslint-config-prettier` 已关闭全部格式类 ESLint 规则），因此**格式漂移只能由 `npm run format:check` 发现**，`npm run lint` 不会报格式问题。
- 前端另有 `eslint-plugin-react` / `jsx-a11y` / `react-hooks` / `react-refresh`；两端均启用 `simple-import-sort`（import/export 排序）与 `noUncheckedIndexedAccess`（tsconfig）。
- 新增游戏的完整步骤见 `docs/architecture.md` 第 3.1 节（后端 9 步 + 前端 5 步）。
- 未经确认不得更改技术栈、目录约定、数据库表结构。

## 4. 编码约定

- TypeScript `strict` 全开，禁止 `any`（前后端 ESLint 均为 `no-explicit-any: error`）。
- 类型导入使用 `import type`（前端开启了 `verbatimModuleSyntax`；两端 ESLint 有 `consistent-type-imports` 强制）。
- 字段默认用 `interface`（`consistent-type-definitions`）；类/接口/类型别名/枚举一律 `PascalCase`；单个函数 `complexity` ≤ 20、`max-depth` ≤ 5、单文件 `max-lines` ≤ 450（`patterns.ts` 复杂度放宽到 30）。
- `synchronize: true` 与在配置层以外读 `process.env` 都会被 ESLint 拦截；前端禁止 `dangerouslySetInnerHTML`。
- 后端文件名 `kebab-case`，类名 `PascalCase`；控制器只做参数解析，业务放 service。
- 前端组件用函数组件 + hooks，样式一律用 Tailwind 工具类，不新增 CSS 文件。
- 注释只写「为什么」，不复述代码。
- 格式交给 prettier：不要手工对齐换行/缩进，改完跑 `npm --prefix <backend|frontend> run format`；交付前用 `npm run format:check` 验证（ESLint 不再报格式问题）。

## 5. 交付前自检（缺一不可）

```bash
npm run lint
npm run format:check
npm run typecheck
npm run build
# 或一键：npm run verify（等价于上面四条顺序执行）
```

涉及接口变更时，同步更新 `README.md` 的接口表。

## 6. 环境注意事项

- 工作区位于 `/mnt/f`（Windows 盘 9p 挂载），`npm install`、`nest build`、`tsc`、`eslint` 都明显偏慢（单次数十秒），属已知情况，不必尝试迁移目录。
- **MySQL 是用户级实例**（不是 systemd 服务）：数据目录 `/mnt/f/21QianYuanYuan/db/mysqldata`，端口 3306，启动脚本 `/mnt/f/21QianYuanYuan/db/start-mysql.sh`。WSL 还原后**必须先跑该脚本**，否则 3306 上是系统 mysql，看不到 `card` 库。
- 系统自带的 `systemctl start mysql` 会抢占 3306 并指向 `/var/lib/mysql`，**不要用**。
- AI 可以用 `backend/.env` 里的凭据直连数据库（账号 `mysqlAdmin`，用户名大小写敏感）；但**不要在回复里输出密码**，也不要把凭据写进被提交的文件。
- 数据库未配置时后端仍能正常启动，health 返回 `not-configured` —— 这是设计行为，不要为了「连上库」去改启动逻辑。
- 长命令（`npm install` / `build` / 迁移）用 `setsid nohup ... > /tmp/x.log 2>&1 &` 脱离会话；**不要并发执行 `nest build`**，会互相破坏 `dist`。

## 7. 文档索引

| 文件 | 内容 |
|---|---|
| `README.md` | 快速开始、接口表 |
| `docs/status.md` | **项目现状快照**：交付清单、验收记录、环境限制、踩坑记录、待决策 |
| `docs/architecture.md` | 架构、模�