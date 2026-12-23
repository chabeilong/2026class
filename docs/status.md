# 项目现状快照

> 最后更新：2026-12-18
> 新会话恢复顺序：本文件 → [`plan.md`](./plan.md)（完整方案）→ 实现阶段再读 `docs/architecture.md` 等
> 说明：项目当前处于**方案已确认、代码尚未开始**阶段。本文只记录已发生的事实与已确认的决策。

---

## 0. 一句话现状

项目为 Windows 桌面宠物应用「**喵时**」（Electron + React + Vite + TS + Tailwind + SQLite/sql.js）：一只橘白小猫悬浮桌面，支持点击随机台词等互动、自由拖拽、统计整台电脑今日/本周活跃使用时长、连续使用过久提醒休息，并提供统计面板、设置与托盘；最终需便携打包成绿色版 `.exe` + zip，保证解压到教师电脑双击即可运行。

**当前仓库仅初始化了 Git、`.gitignore` 和本规划文档，尚未安装依赖、尚未编写任何应用代码。**

---

## 1. 仓库与环境事实（已实测）

| 项                         | 事实                                                                                                                                          |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| 项目路径                   | `/home/student/work/project` 是软链接，实际路径 `/mnt/f/21QianYuanYuan/project`（F 盘 9p 挂载，构建较慢）                                     |
| Git 分支                   | `main`，已关联上游 `origin/project`（`main...origin/project`）                                                                                |
| Git 远程                   | `origin = https://github.com/chabeilong/2026class.git`（远程另有 `main`、`master`、`poker-playground`，本项目推在 `project` 分支）            |
| 最近提交                   | `7294aad docs: initialize project repository with gitignore and plan`（旧版文档，未包含本次桌面宠物内容）                                     |
| Git 身份                   | `git config user.name/email` 未写入；此前提交使用单次 `-c user.name="chabeilong" -c user.email="chabeilong@users.noreply.github.com"`，不修改 git config |
| 工作区文件                 | `.gitignore`、`docs/status.md`、`docs/plan.md`、`.codebuddy/`（未跟踪）                                                                       |
| Node / npm                 | v24.21.0 / 12.0.2（WSL 内）                                                                                                                   |
| WSL 环境                   | Ubuntu 26.04.1，WSLg 可用（`DISPLAY=:0`、`WAYLAND_DISPLAY=wayland-0`），npm registry 可达                                                     |
| Windows 环境               | Windows 10 19044（Win10 21H2），**Windows 侧未安装 node/npm**；可从 WSL 经 `cmd.exe` 调用 Windows 程序                                        |
| 缺失工具                   | 无 `wine`、`xvfb`、`sqlite3` CLI、Chrome/Chromium                                                                                             |
| 旧项目参考（只读，不修改） | `/home/student/work/PokerPlayground`（Vite+React+Tailwind 前端 / NestJS+MySQL 后端，工程规范与文档流可借鉴）                                  |

---

## 2. 已完成

- [x] 2026-12-17：在 `/mnt/f/21QianYuanYuan/project` 执行 `git init`（分支 `main`）
- [x] 2026-12-17：创建 `.gitignore`（Node/Next 产物、日志、环境变量、SQLite、编辑器/系统文件等）
- [x] 2026-12-17：首次提交 `7294aad`，并配置远程 `origin`、推送至远程分支 `project`
- [x] 2026-12-18：完成桌面宠物「喵时」的完整方案讨论并更新 `docs/plan.md`、`docs/status.md`（取代此前的"实时多人你画我猜"方案）

---

## 3. 尚未开始（下一步）

全部实现工作未开始。按计划待办顺序：

1. **setup-foundation**：安装依赖（AI 代装）并搭建 Electron + electron-vite + React + TS + Tailwind + shadcn 风格组件脚手架，配置 lint/format/test/verify 门禁
2. **shared-and-database**：实现 shared 纯逻辑（统计/采样/提醒/台词/Zod/拖拽坐标）与 sql.js SQLite 数据库、迁移及 Repository
3. **main-services**：主进程核心（窗口、托盘与「重置宠物位置」、IPC、单实例、5 秒采样、通知提醒、开机自启、自由拖拽落库）
4. **pet-ui**：SVG 小猫多状态动画与透明宠物窗（自由拖拽、点击台词气泡、悬停、双击、右键菜单、点击穿透）
5. **dashboard-settings-ui**：统计面板（四卡、周柱状图、历史）与设置页、手绘贴纸风样式
6. **tests-and-visual**：Vitest 单测/集成/组件测试 + playwright-cli 截图走查
7. **portable-pack**：win32 便携打包脚本产出 exe 与 zip，异机路径/全新数据目录冒烟 + Windows 验证清单
8. **docs-and-commit**：补全 README/AGENTS/架构/测试文档并提交 Git

---

## 4. 已定决策（今天确认）

- **方向**：Windows 桌面宠物「喵时」（替代此前讨论的实时多人「你画我猜」网页游戏方案，旧方案作废）。
- **形态**：`.exe` 桌面应用（Web 做不了透明置顶、托盘、整机活跃检测、自启）。
- **框架**：Electron + electron-vite + React 19 + Vite 5 + TypeScript strict + Tailwind 3.4.17 + shadcn 风格 Radix 组件 + zod + recharts + lucide-react；不采用 Tauri（Rust/MSVC 风险高）。旧项目 NestJS+MySQL 后端不沿用。
- **宠物形象**：一只橘白小猫，用 SVG + CSS 动画自绘；单击随机台词气泡 + 开心动画（带冷却）、双击开统计、悬停显示今日活跃与倒计时、右键菜单、长时间活跃变困倦、提醒时举牌气泡。
- **自由拖拽**：鼠标把猫拖到哪里猫就停在哪里，**不做任何屏幕边界/工作区约束**（负坐标、跨屏坐标都可），松开后保存实际坐标、启动原样恢复；托盘提供「重置宠物位置」作为兜底。
- **时长口径**：整台电脑活跃时长（`powerMonitor.getSystemIdleTime()` 判定），不按应用统计（后续扩展）。
- **数据库**：sql.js（SQLite WASM，无原生模块）单文件 `app.getPath('userData')/miao-time.db`，含 `schema_migrations`、`usage_daily`、`reminder_log`、`app_settings`、`window_state` 五表，迁移幂等、原子写、损坏 `.bak` 回退。
- **工程五要素**：架构选型、数据库设计、程序分层、Lint 静态检查、自动化测试均已写入 `docs/plan.md`，实现时必须落地并体现在文档中。
- **跨电脑交付**：便携绿色版文件夹 + zip（免安装、零原生模块、零外部 CDN、路径相对化、兼容中文用户名与空格路径）；每次改动后重跑打包；异机模拟冒烟 + Windows 人工验证清单。
- **约束**：不修改旧项目 `PokerPlayground`；不修改 git config；依赖由 AI 安装；WSLg 预览 Electron 需 `--no-sandbox`；F 盘慢，避免并发安装/构建。

---

## 5. 文档索引

| 文件             | 内容                                                                                                                           |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `docs/status.md` | 本文件：项目现状、环境事实、已完成/待办、已定决策                                                                              |
| `docs/plan.md`   | 桌面宠物完整方案：架构选型、数据库设计、程序分层、Lint、自动化测试、采样与提醒规则、界面规划、跨电脑打包保证、目录结构与里程碑 |

> 实现开始后应按计划新增：`docs/architecture.md`、`docs/test-plan.md`、`README.md`、`AGENTS.md`、`plans/roadmap.md`。

---

## 6. 新会话快速恢复

```bash
cd /home/student/work/project
git status --short --branch   # 当前应只有 .codebuddy/ 与本次文档改动
ls -la                         # 查看是否已有脚手架文件
```

先读 `docs/status.md` → `docs/plan.md`，确认用户意图（开始实现 / 修改方案 / 仅更新文档）后再动手。
