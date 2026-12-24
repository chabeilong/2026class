# 喵时 · 项目现状快照

> 最后更新：2026-12-24  
> 新会话阅读顺序：本文件 → [`assignment-checklist.md`](assignment-checklist.md) → [`handoff.md`](handoff.md) → [`plan.md`](plan.md) → [`architecture.md`](architecture.md) / [`database.md`](database.md) / [`test-plan.md`](test-plan.md)  
> 状态：**开发完成，测试与打包验证通过，文档已补齐，2026-12-24 改动已提交**。2026-12-23 已有 Git 提交；2026-12-24 补充自动化 E2E、exe 文件图标、SQL 导出、考试回答与同学试用文档并已提交；项目分支历史作者/提交者邮箱已统一替换为 GitHub noreply（不含个人联系方式），本地旧历史对象已清理，远程 `project` 分支需强制推送一次（详见 [`handoff.md`](handoff.md)）。本机仓库：`/home/chabeilong/work/project`（原开发机 `/home/student/work/project`）。

## 1. 一句话现状

Windows 桌面宠物「喵时」已完成全部功能、工程门禁、自动化测试（含 Electron 端到端测试）、浏览器视觉走查、Windows 便携打包与异机路径冒烟；2026-12-24 改动已提交，构建产物在 `release/`（不提交）。

## 2. 已完成功能清单

- 透明无边框置顶小猫悬浮窗、单实例、托盘菜单、托盘重置位置
- 交互：单击随机台词 + 开心动画（2s 冷却）、双击打开统计（500ms 判定窗口、单击延迟 520ms）、悬停显示今日活跃与下次休息倒计时、右键菜单、连续活跃偏久困倦、休息提醒举牌气泡（稍后提醒/知道啦）+ 系统通知 + 提示音
- 自由拖拽：完全自由无屏幕边界约束，支持负坐标；松手落库 `window_state`；启动原样恢复；托盘「重置宠物位置」兜底
- 透明区域点击穿透（命中测试 + `setIgnoreMouseEvents`）
- 整机活跃统计：5 秒采样、60 秒落盘、锁屏/休眠不计时、跨天新日期、今日 + 本周周一至周日 + 最近 7 天历史
- 休息提醒状态机、稍后提醒、离开重置、今日提醒次数
- 统计面板（四卡、周柱状图、历史、空状态、返回、设置）与设置窗口（滑杆/开关/恢复默认/保存提示）
- SQLite（sql.js WASM）单文件持久化、幂等迁移、原子写、损坏 `.bak` 备份重建
- 渲染层加固：加载占位、加载失败提示、AppErrorBoundary、统计/设置窗口就绪后显示、加载失败重试
- 图标生成（PNG/ICO）；打包脚本通过 `resedit` 把 `resources/icon.ico` 写入 `MiaoTime.exe` 文件图标；便携 win32 打包脚本与纯 Node ZIP 写入器、`使用说明.txt`
- Electron 端到端自动化测试（`e2e/app.e2e.mjs`，playwright-core）：真实启动窗口，验证单击台词、双击打开统计、设置修改保存、逐级返回与 sqlite 数据库校验

## 3. 仓库与环境事实

- 本机仓库：`/home/chabeilong/work/project`；原开发机：`/home/student/work/project`（软链 → `/mnt/f/21QianYuanYuan/project`，WSL 与 Windows F 盘同一目录；F 盘 9p 较慢，避免并发构建）
- 本机桌面成品：`C:\Users\DELL\Desktop\喵时\MiaoTime.exe`（目录共 681 个文件，已同步 2026-12-24 最新便携版，exe SHA256 与 `release/` 一致）
- Git：`origin = https://github.com/chabeilong/2026class.git`；本地跟踪远程 `project`；远程其它分支 `main`/`master`/`poker-playground` 不动
- Git 身份未写入 config；提交使用单次 `git -c user.name=... -c user.email=... commit -m "..."`，不在仓库文档中记录个人邮箱
- 环境：原开发机 WSL Ubuntu 26.04、WSLg、Node v24.21.0 / npm 12.0.2；Windows 10 19044。本机为 WSL + Windows 10（用户 DELL），Node 使用临时工具路径 v24.14.0（无系统 node/npm）；本机运行 Linux Electron 缺少系统库，临时补齐 `libnspr4`/`libnss3`/`libasound2` 后 E2E 通过（正常 Windows 桌面使用打包 exe 不受影响）
- 依赖变更（2026-12-24）：devDependencies 新增 `playwright-core`（E2E 驱动 Electron）与 `resedit`（打包期写入 exe 图标）；打包运行时仍只包含 `sql.js` 与 `zod`
- 开发环境注意：工具启动的 Windows 子进程可能带进程级 `ELECTRON_RUN_AS_NODE=1`（仅该进程，未写入用户/系统环境变量），冒烟时在 PowerShell 中清除；正常双击不受影响
- 数据目录：`%APPDATA%\miao-time\miao-time.db`（原开发机用户 `Student`，本机用户 `DELL`）

## 4. 验证状态

- `npm run verify`：2026-12-24 lint / format:check / typecheck / 103 条测试 / build 全部通过（详见 [`test-plan.md`](test-plan.md)）；`npm run verify:full` 已接入脚本（verify + E2E），发版/交付前运行
- 自动化测试：18 个测试文件、103 条测试通过（单测、数据层集成、TrackerService 集成、托盘模板、导航栈、UI 组件、架构边界）；另新增 Electron E2E（`npm run test:e2e`）通过：启动 → 单击台词 → 双击打开统计 → 设置修改保存 → 返回层级 → 关闭后校验 sqlite（WSLg + Linux Electron）
- 浏览器视觉走查：playwright-cli 打开 `#/pet`、`#/dashboard`、`#/settings`，桌面/窄窗截图保存在 `docs/screenshots/`，控制台无错误
- 打包产物（2026-12-24 重新打包，已写入 exe 图标）：
  - `release/MiaoTime-win32-x64/MiaoTime.exe`（免安装绿色目录）
  - `release/MiaoTime-win32-x64.zip`（681 个文件，168.6 MiB）
  - SHA256：`423a6a4037fba20546e8a463489b91ebf87c4f1b0ac259d73e2ee4c47e764bd1`
  - resedit 检查 exe 图标资源组存在（id 1 / lang 1033 / 4 个图标）；新 exe 在中文/空格数据目录冒烟后生成 `miao-time.db`
- 异机模拟冒烟（2026-12-23 记录仍有效）：Python `zipfile.testzip()` 通过；Windows 自带 `Expand-Archive` 解压含中文/空格目录成功；在 `教师电脑 测试\喵时 便携版` + 全新 `用户 数据\崭新配置` 启动成功，数据库 5 张表与默认设置/窗口位置正确；中文路径下通过 CDP 模拟真实双击小猫，统计面板内容完整渲染；2026-12-24 新 zip 完整性、中文/空格目录解压、嵌入图标后的新 exe 启动冒烟已重新验证
- 用户桌面实际运行已验证：双击小猫打开统计面板、返回键、数据持久化（真实用户数据已记录活跃时长）
- 交付补充（2026-12-23）：根目录新增 `miao-time.sql`（5 张表建表语句 + 演示数据，可在空 SQLite 库还原）与 `考试.md`（七题回答）；README 补充 SQL 还原与“无需 .env / 无演示账号”说明；清理文档中的个人邮箱
- 本次补充（2026-12-24）：自动化 E2E 与 `verify:full`、exe 文件图标、`miao-time.sql` 导出校验、`考试.md`、同学解压试用说明（[`classmate-trial.md`](classmate-trial.md)）、要求核对清单（[`assignment-checklist.md`](assignment-checklist.md)）、桌面最新便携版同步、文档与考试回答同步更新

## 5. 仍需人工确认 / 待办

- 锁屏/休眠期间不补计、系统通知展示、开机自启、提醒声音、多显示器下自由拖拽负坐标等依赖真实桌面交互的项目，按 [`test-plan.md`](test-plan.md) 第 4 节清单逐项确认
- 同学解压试用：按 [`classmate-trial.md`](classmate-trial.md) 把最新 zip 发给同学试一次并补全记录（尚未记录）
- `npm run test:e2e` 目前在 WSLg + Linux Electron 通过；Windows 真机可再运行一次留记录
- 换模型/新会话的最终 Review（用户计划最后做）
- 远程同步：本地 `main` 已重写历史（作者/提交者邮箱已替换为 GitHub noreply），远程 `project` 分支仍为旧历史，需要执行 `git push --force origin main:project`（详见 [`handoff.md`](handoff.md)）
- 可选扩展（按应用统计、历史详情/每日目标/成就、安装器）：用户明确 2026-12-24 因时间原因本轮不做

## 6. 下一步可选扩展

1. 按应用统计使用时长（新增 migration version 2 与 `app_usage_daily` 表）
2. 统计历史详情页 / 每日目标 / 成就
3. 桌面快捷方式安装器或单文件 NSIS 安装包（当前为绿色便携版）

## 7. 文档索引

- [`README.md`](../README.md)：项目介绍、截图、运行交付、开发与常见问题
- [`AGENTS.md`](../AGENTS.md)：协作约定与工程边界
- [`assignment-checklist.md`](assignment-checklist.md)：四张要求图核对、核心/延伸功能分类、交付四样与规则边界
- [`handoff.md`](handoff.md)：跨电脑同步步骤与 2026-12-24 会话交接记录
- [`plan.md`](plan.md)：规划与完成情况
- [`architecture.md`](architecture.md)：架构、分层、IPC、自由拖拽、采样提醒、打包
- [`database.md`](database.md)：数据库设计、表结构、迁移与持久化
- [`test-plan.md`](test-plan.md)：测试分层、冒烟记录、Windows 人工验收清单
- [`classmate-trial.md`](classmate-trial.md)：同学解压试用说明与记录模板
- [`miao-time.sql`](../miao-time.sql)：数据库建表语句与演示数据导出（SQLite SQL）
- [`考试.md`](../考试.md)：大作业考试七题回答
- `docs/screenshots/`：pet-idle / pet-dialogue / pet-hover / dashboard-desktop / dashboard-narrow / settings-desktop / settings-narrow
