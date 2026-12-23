# 喵时 · 项目现状快照

> 最后更新：2026-12-23  
> 新会话阅读顺序：本文件 → [`handoff.md`](handoff.md) → [`plan.md`](plan.md) → [`architecture.md`](architecture.md) / [`database.md`](database.md) / [`test-plan.md`](test-plan.md)  
> 状态：**开发完成，测试与打包验证通过，文档已补齐，已完成 Git 提交**。代码位于 `/home/student/work/project`。

## 1. 一句话现状

Windows 桌面宠物「喵时」已完成全部功能、工程门禁、自动化测试、浏览器视觉走查、Windows 便携打包与异机路径冒烟；当前仓库在 `main` 分支，构建产物在 `release/`（不提交）。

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
- 图标生成（PNG/ICO）、便携 win32 打包脚本与纯 Node ZIP 写入器、`使用说明.txt`

## 3. 仓库与环境事实

- 项目根：`/home/student/work/project`（软链 → `/mnt/f/21QianYuanYuan/project`，WSL 与 Windows F 盘同一目录；F 盘 9p 较慢，避免并发构建）
- Git：分支 `main`，远程 `origin = https://github.com/chabeilong/2026class.git`；本地 `main` 跟踪 `origin/project`；远程其它分支 `main`/`master`/`poker-playground` 不动
- Git 身份未写入 config；提交使用 `git -c user.name="chabeilong" -c user.email="chabeilong@users.noreply.github.com" commit -m "..."`
- 环境：WSL Ubuntu 26.04、WSLg、Node v24.21.0 / npm 12.0.2；Windows 10 19044（无 Node/npm）；npm registry 可达
- 开发环境注意：工具启动的 Windows 子进程可能带进程级 `ELECTRON_RUN_AS_NODE=1`（仅该进程，未写入用户/系统环境变量），冒烟时在 PowerShell 中清除；正常双击不受影响
- 数据目录：`%APPDATA%\miao-time\miao-time.db`（当前用户 `C:\Users\Student\AppData\Roaming\miao-time`）

## 4. 验证状态

- `npm run verify`：lint / format:check / typecheck / test / build 全部通过（详见 [`test-plan.md`](test-plan.md)）
- 自动化测试：18 个测试文件，103 条测试通过（单测、数据层集成、TrackerService 集成、托盘模板、导航栈、UI 组件、架构边界）
- 浏览器视觉走查：playwright-cli 打开 `#/pet`、`#/dashboard`、`#/settings`，桌面/窄窗截图保存在 `docs/screenshots/`，控制台无错误
- 打包产物：
  - `release/MiaoTime-win32-x64/MiaoTime.exe`（免安装绿色目录）
  - `release/MiaoTime-win32-x64.zip`（681 个文件，168.7 MiB）
  - SHA256：`6208130b8c6334a37fccca715c29aa7a23d3a59dfcff6a86af544fe4088e8fb3`
- 异机模拟冒烟（2026-12-23）：Python `zipfile.testzip()` 通过；Windows 自带 `Expand-Archive` 解压含中文/空格目录成功；在 `教师电脑 测试\喵时 便携版` + 全新 `用户 数据\崭新配置` 启动成功，数据库 5 张表与默认设置/窗口位置正确；中文路径下通过 CDP 模拟真实双击小猫，统计面板内容完整渲染
- 用户桌面实际运行已验证：双击小猫打开统计面板、返回键、数据持久化（真实用户数据已记录活跃时长）

## 5. 仍需人工确认（Windows 体验项）

- 锁屏/休眠期间不补计、系统通知展示、开机自启、提醒声音、多显示器下自由拖拽负坐标等依赖真实桌面交互的项目，按 [`test-plan.md`](test-plan.md) 第 4 节清单逐项确认

## 6. 下一步可选扩展

1. 按应用统计使用时长（新增 migration version 2 与 `app_usage_daily` 表）
2. 统计历史详情页 / 每日目标 / 成就
3. 桌面快捷方式安装器或单文件 NSIS 安装包（当前为绿色便携版）
4. 将 `resources/icon.ico` 写入 exe 嵌入图标（当前窗口/托盘图标已自定义，exe 文件图标仍为 Electron 默认；需要 Windows 资源编辑工具）

## 7. 文档索引

- [`README.md`](../README.md)：项目介绍、截图、运行交付、开发与常见问题
- [`AGENTS.md`](../AGENTS.md)：协作约定与工程边界
- [`handoff.md`](handoff.md)：跨电脑同步步骤与今日收尾交接
- [`plan.md`](plan.md)：规划与完成情况
- [`architecture.md`](architecture.md)：架构、分层、IPC、自由拖拽、采样提醒、打包
- [`database.md`](database.md)：数据库设计、表结构、迁移与持久化
- [`test-plan.md`](test-plan.md)：测试分层、冒烟记录、Windows 人工验收清单
- `docs/screenshots/`：pet-idle / pet-dialogue / pet-hover / dashboard-desktop / dashboard-narrow / settings-desktop / settings-narrow
