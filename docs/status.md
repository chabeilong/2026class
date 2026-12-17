# 项目现状快照

> 最后更新：2026-12-17
> 新会话恢复顺序：本文件 → [`plan.md`](./plan.md)（完整规划）→ `plans/roadmap.md`（实现阶段再建）
> 说明：项目当前处于**规划完成、代码尚未开始**阶段；本文只记录已发生的事实与已确认的决策。

---

## 0. 一句话现状

`/home/student/work/project`（实际位于 `/mnt/f/21QianYuanYuan/project`）已初始化 Git 仓库并创建 `.gitignore`，**尚无任何项目代码或提交**。已确定的项目为「可扩展的实时多人网页游戏平台」，首个玩法为「你画我猜」，技术方案与页面/架构设计见 `docs/plan.md`，等待开始实现。

---

## 1. 仓库与环境事实（已实测）

| 项 | 事实 |
|---|---|
| 项目路径 | `/home/student/work/project` 是软链接，实际路径 `/mnt/f/21QianYuanYuan/project`（Windows F 盘，9p 挂载） |
| Git 状态 | 分支 `master`，`git init` 已完成；仅 `.gitignore` 未跟踪；**0 提交** |
| Git 身份 | `user.name`、`user.email` 均为空，**提交前需用户自行配置** |
| Node / npm | Node v24.21.0，npm 12.0.2 |
| 缺失工具 | 无 `sqlite3` CLI、无 `psql`、无 `docker`、无本机浏览器（chromium/chrome） |
| 当前文件 | `.git/`、`.gitignore`、`docs/status.md`、`docs/plan.md` |

> 注意：当前仓库在 F 盘（9p），构建速度会比 WSL 原生目录慢，`npm install` / `next build` 等命令耐心等待，避免并发执行 build。
> 旧项目参考（只读、不要修改）：`/home/student/work/PokerPlayground`（实际同样在 F 盘 `21QianYuanYuan/PokerPlayground`）。

---

## 2. 已完成

- [x] 2026-12-17：在 `/mnt/f/21QianYuanYuan/project` 执行 `git init`
- [x] 2026-12-17：创建 `.gitignore`（Node/Next.js 产物、日志、环境变量、SQLite `.db`、编辑器/系统文件）
- [x] 2026-12-17：完成项目方向讨论与技术方案规划，落盘为 `docs/plan.md`

---

## 3. 尚未开始（下一步）

全部实现工作均未开始，计划中的待办按依赖顺序为：

1. **setup-foundation**：Next.js + Tailwind + shadcn/ui + Socket.IO 自定义服务，ESLint/Prettier/Vitest 门禁脚手架
2. **shared-contracts**：共享房间/Socket 事件契约、`GameModule` 接口、Drizzle SQLite 表结构
3. **server-platform**：房间管理、会话重连、房主转让、计时循环、事件处理、战绩落库
4. **draw-guess-module**：「你画我猜」纯逻辑模块（轮次、词库、落笔与猜词、计分、名次、边界守卫）
5. **tests-core**：规则/计分单测 + Socket.IO 多客户端集成测试
6. **frontend-pages**：手绘风首页、房间对局页、排行榜、玩法说明页
7. **e2e-visual**：用 `playwright-cli` 验证双客户端实时对局并截图走查
8. **docs-verify**：补全 README/AGENTS/架构与规则文档，跑通 `verify`，按里程碑提交 Git

---

## 4. 已定决策

- **项目方向**：实时多人网页游戏平台（下一步先交付「你画我猜」完整可玩版），后续按模块扩展新玩法（如谁是卧底）。
- **形式**：网站，不做 `.exe`。理由：浏览器打开即玩、易分享展示；`.exe`（Tauri/Electron）仍需服务器且 WSL 下调试桌面窗口不便。
- **实时机制**：Socket.IO 同源长连接；服务器持权威房间状态并广播；断线重连用 localStorage 会话 token + 房间快照；不需要 WebRTC。
- **技术栈**（尝试新栈）：Next.js（App Router）+ React 19 + TypeScript strict + Tailwind CSS v4 + shadcn/ui + Socket.IO + Zod + SQLite（better-sqlite3）+ Drizzle ORM。单进程同源部署在 `0.0.0.0:3000`。
- **工程纪律**（延续旧项目）：类型感知 ESLint、Prettier、`verify` = lint + format:check + typecheck + test + build、Vitest + socket.io-client 集成测试 + 边界守卫测试、文档流齐全、尽早持续提交（不再 0 commit）。
- **兼容边界**：不修改旧项目 `PokerPlayground`；不修改 git config（提交前提醒用户配置身份）。

---

## 5. 文档索引

| 文件 | 内容 |
|---|---|
| `docs/status.md` | 本文件：项目现状、环境事实、已完成/待办 |
| `docs/plan.md` | 2026-12-17 Plan 模式讨论形成的完整方案：需求、选型、架构、协议、页面规划、目录结构、里程碑 |

---

## 6. 新会话快速恢复

```bash
cd /home/student/work/project
git status --short --branch   # 当前应为 No commits yet on master
ls -la                         # 查看是否已有脚手架文件
```

先读 `docs/status.md` → `docs/plan.md`，确认用户当前想做什么（继续按计划实现 / 调整方向 / 仅文档更新）后再动手。
