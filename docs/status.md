# 喵时 · 项目现状快照

> 最后更新：2026-12-25
>
> 新会话阅读顺序：本文件 → [`session-2026-12-25.md`](session-2026-12-25.md)（最近一次会话逐轮记录） → [`session-2026-12-24.md`](session-2026-12-24.md)（前一次会话逐轮记录） → [`assignment-checklist.md`](assignment-checklist.md) → [`handoff.md`](handoff.md) → [`plan.md`](plan.md) → [`architecture.md`](architecture.md) / [`database.md`](database.md) / [`test-plan.md`](test-plan.md)
> 状态：**开发完成，测试与打包验证通过，文档已补齐**。2026-12-25 完成一轮规范 Review 与修正，并按用户要求清理 Git 历史个人邮箱、重新打包与同步桌面副本；所有改动（24 日晚间修复、误合并文件清理、形象与外观、文档与本轮修正）**均未提交**。**Git 现状（2026-12-25）**：本地 `project` 已重写为 13 个提交、作者/提交者全部为 `chabeilong@users.noreply.github.com`，本地对象库已无个人邮箱；远程 `origin/project` 仍为旧历史，**需用户用 GitHub 用户名 + PAT 执行一次 `git push --force origin project`**（详见 [`handoff.md`](handoff.md)）。本机仓库：`/home/chabeilong/work/project`（原开发机 `/home/student/work/project`）。

## 1. 一句话现状

Windows 桌面宠物「喵时」已完成全部功能、工程门禁、自动化测试（含 Electron 端到端测试）、浏览器视觉走查、Windows 便携打包与异机路径冒烟；2026-12-24 晚间修复了开机自启默认值/计时继承、便携数据目录与周统计保留、统计/设置窗口互斥切换三个问题，最新便携包已重新生成，构建产物在 `release/`（不提交）。

## 2. 已完成功能清单

- 透明无边框置顶小猫悬浮窗、单实例、托盘菜单（含「形象切换」子菜单，可直接切换力猫/萌猫/呆猫）、托盘重置位置；右键小猫菜单复用同一模板，同样支持「形象切换」子菜单
- 交互：单击随机台词 + 开心动画（2s 冷却）、双击打开统计（500ms 判定窗口、单击延迟 520ms）、悬停显示今日活跃与下次休息倒计时、右键菜单、连续活跃偏久困倦、休息提醒举牌气泡（稍后提醒/知道啦）+ 系统通知 + 提示音。台词池：通用 3 句（工作累了就看看我吧，喵～ / 喵？你在忙什么呀？ / 记得眨眨眼睛放松一下哦。）+ 各形象专用 3 句（力猫：今天锻炼肌肉了吗！/ 咪，强壮！人，也要强壮！/ 肌肉 ✧ω✧；萌猫：加油呀~ / 祝你工作顺利~ / 保持好心情=^ω^=；呆猫：开饭了吗？/ 吃什么？/ 进食=ΦωΦ=）
- 自由拖拽：完全自由无屏幕边界约束，支持负坐标；松手落库 `window_state`；启动原样恢复；底部计时器进度环也可拖动（不触发单击/双击），作为小猫被拖到屏幕外时的兜底把手；托盘「重置宠物位置」兜底
- 透明区域点击穿透（命中测试 + `setIgnoreMouseEvents`）
- 整机活跃统计：屏幕亮着（未锁屏/未休眠/未暂停）即计入，不再受 60 秒空闲阈值影响；5 秒采样、60 秒落盘、锁屏/休眠不计时、跨天新日期、今日 + 本周周一至周日 + 最近 7 天历史
- 休息提醒状态机、稍后提醒、离开达到重置时长（默认 5 分钟，可调至 8 分钟等）仅重置连续活跃计时、今日提醒次数；暂停统计时冻结连续活跃与稍后提醒，恢复时弹出原生对话框「是否继续上次的时间？」（是：继续上次剩余时间；否：重新计时），暂停状态下重启也保留暂停前的连续活跃
- 统计面板（四卡、周柱状图、历史、空状态、返回、设置）与设置窗口（滑杆/开关/恢复默认/保存提示）
- 形象切换：统计面板右上角（统计中与设置左侧）新增「形象切换」按钮，点击弹出标题为「形象切换」的卡片展示三种小猫形象——力猫（橘白，默认，带胸肌/腹肌/前腿肌肉线条；单击时不闭眼、不眨眼，漂浮效果为哑铃而非爱心）、萌猫（纯白）、呆猫（纯黑）；点击卡片立即切换并持久化到 `app_settings.pet_appearance`，宠物窗口实时同步。呆猫使用专属造型：蹲坐姿态、伸直前腿、绿色竖瞳、奔驰嘴、尾巴绕在脚边
- 窗口切换：从统计面板打开设置时统计窗关闭，只显示设置窗；设置页点击返回重新打开统计面板；统计面板返回回到小猫桌面
- SQLite（sql.js WASM）单文件持久化、幂等迁移 v1/v2/v3（v2 新增 `runtime_state`，v3 新增 `pet_appearance`）、原子写、损坏 `.bak` 备份重建
- 开机自启默认开启（迁移 v2 将旧库默认值同步为 1；仅 Windows 打包版生效）；退出后重启继承今日活跃；连续活跃/倒计时按真实时间连续计算，关闭应用期间时间照常扣除（退出时 43′27″，5 分钟后重开 38′27″），跨周期按周期顺延
- 便携数据目录：打包版数据库默认存 exe 同级 `data/miao-time.db`（自动迁移旧 AppData 数据，不可写时回退 userData），避免环境还原 C 盘造成昨日记录丢失；zip 排除 `data/`
- 渲染层加固：加载占位、加载失败提示、AppErrorBoundary、统计/设置窗口就绪后显示、加载失败重试
- 图标生成（PNG/ICO）；打包脚本通过 `resedit` 把 `resources/icon.ico` 写入 `MiaoTime.exe` 文件图标；便携 win32 打包脚本与纯 Node ZIP 写入器、`使用说明.txt`
- Electron 端到端自动化测试（`e2e/app.e2e.mjs`，playwright-core）：真实启动窗口，验证单击台词、双击打开统计、形象切换卡片切换呆猫并实时生效、统计打开设置后统计窗关闭、设置保存、设置返回重新打开统计、统计返回后小猫仍在与 sqlite 数据库校验（6 张表、迁移 v3、默认开机自启、保存形象）

## 3. 仓库与环境事实

- 本机仓库：`/home/chabeilong/work/project`；原开发机：`/home/student/work/project`（软链 → `/mnt/f/21QianYuanYuan/project`，WSL 与 Windows F 盘同一目录；F 盘 9p 较慢，避免并发构建）
- 本机桌面成品：`C:\Users\DELL\Desktop\喵时\MiaoTime.exe`（目录共 681 个文件；2026-12-25 已把 `resources\app\out` 与 `package.json` 更新为当日最新包内容，`data\miao-time.db` 保留，exe 未变且 SHA256 与 `release/` 一致；应用重启后生效）
- Git：`origin = https://github.com/chabeilong/2026class.git`；本地跟踪远程 `project`；远程其它分支 `main`/`master`/`poker-playground` 不动
- Git 身份未写入 config；提交使用单次 `git -c user.name=... -c user.email=... commit -m "..."`，不在仓库文档中记录个人邮箱
- 环境：原开发机 WSL Ubuntu 26.04、WSLg、Node v24.21.0 / npm 12.0.2；Windows 10 19044。本机为 WSL + Windows 10（用户 DELL），Node 使用临时工具路径 v24.14.0（无系统 node/npm）；本机运行 Linux Electron 缺少系统库，临时补齐 `libnspr4`/`libnss3`/`libasound2` 后 E2E 通过（正常 Windows 桌面使用打包 exe 不受影响）
- 依赖变更（2026-12-24）：devDependencies 新增 `playwright-core`（E2E 驱动 Electron）与 `resedit`（打包期写入 exe 图标）；打包运行时仍只包含 `sql.js` 与 `zod`
- 开发环境注意：工具启动的 Windows 子进程可能带进程级 `ELECTRON_RUN_AS_NODE=1`（仅该进程，未写入用户/系统环境变量），冒烟时在 PowerShell 中清除；正常双击不受影响
- 数据目录：打包版默认 exe 同级 `data\miao-time.db`（本机 `F:\21QianYuanYuan\project\release\MiaoTime-win32-x64\data\miao-time.db`）；目录不可写/开发模式回退 `%APPDATA%\miao-time\miao-time.db`（原开发机用户 `Student`，家里电脑用户 `DELL`）

## 4. 验证状态

- `npm run verify`：2026-12-25 重新执行，lint / format:check / typecheck / **21 个测试文件、132 条测试** / build 全部通过（详见 [`test-plan.md`](test-plan.md)）；`npm run verify:full` 已接入脚本（verify + E2E），发版/交付前运行
- 自动化测试：当前 21 个测试文件、132 条测试通过；Electron E2E 历史记录曾在 WSLg + Linux Electron 通过，覆盖形象切换、统计/设置窗口互斥与返回、设置保存和数据库 6 张表/迁移版本 [1,2,3] 等。2026-12-25 复跑时临时运行库已清理，Electron 因缺少 `libnspr4`/`libnss3`/`libasound2` 等在启动前退出，因此本次不记为 E2E 通过；需在 Windows 真机或补齐 Linux 运行库后重跑（E2E 的用途与不跑的影响见 [`session-2026-12-25.md`](session-2026-12-25.md) 第 3.4 节）
- 浏览器视觉走查：playwright-cli 打开 `#/pet`、`#/dashboard`、`#/settings`，桌面/窄窗截图保存在 `docs/screenshots/`，控制台无错误
- 打包产物（2026-12-25 规范修正 + `schema_migrations` 移入 `schema.ts` 后重新打包，已写入 exe 图标）：
  - `release/MiaoTime-win32-x64/MiaoTime.exe`（免安装绿色目录，exe SHA256 `8d062bef7b863862690d73d7db74d834dd4b67a080ae4f7034a7654627584ea2`，与 12-24 一致）
  - `release/MiaoTime-win32-x64.zip`（681 个文件，168.7 MiB；已排除 `data/` 数据目录；`zipfile.testzip()` 通过）
  - zip SHA256：`fd94d0628143106a06c54e668f9e10d31c7f6ac0c44289dd6ee6bb79ca21a160`（当前值，以 `release/MiaoTime-win32-x64.zip.sha256` 为准；同日稍早的 `632063b9…` 以及此前的 `7693dc4a…`、`bee29575…`、`423a6a40…` 均为已被取代的旧包）
  - 历史记录：`7693dc4aaec011b1b2458d21928a1f3131775855960915440733a6c680209b68`（2026-12-24 23:19 重新打包：呆猫瘦长脸、尾巴贴右后腿外侧绕到脚前且尾根藏在后腿后方无拼接线、三叉嘴三线等长；桌面 `C:\Users\DELL\Desktop\喵时\resources\app` 已同步为同一份最新应用资源，exe 未变）
  - resedit 检查 exe 图标资源组存在（id 1 / lang 1033 / 4 个图标）；旧版新 exe 冒烟日志确认自动迁移旧 AppData 数据到 `data\miao-time.db`、注册表 Run 项 `com.chabeilong.miaotime` 指向 exe、数据库迁移 [1,2]、`launch_at_login=1`、`runtime_state` 存在；迁移 v3 已由单元测试覆盖，桌面新版待重启后生效
- 异机模拟冒烟（2026-12-23 记录仍有效）：Python `zipfile.testzip()` 通过；Windows 自带 `Expand-Archive` 解压含中文/空格目录成功；中文路径下通过 CDP 模拟真实双击小猫，统计面板内容完整渲染；2026-12-24 新 zip 完整性、exe 图标与启动冒烟已重新验证
- 用户桌面实际运行已验证：双击小猫打开统计面板、返回键、数据持久化（真实用户数据已记录活跃时长）；本次用户反馈的三个问题已修复并复测
- 交付补充（2026-12-23）：根目录 `miao-time.sql`（6 张表建表语句 + 演示数据，迁移版本 3，可在空 SQLite 库还原）与 `考试.md`（七题回答）；README 补充 SQL 还原与“无需 .env / 无演示账号”说明；清理文档中的个人邮箱
- 规范 Review（2026-12-25）：对照 `AGENTS.md` 全量复查并修正——IPC `setIgnoreMouseEvents` 入参改用 Zod 校验；双击/单击阈值常量移入 `src/shared/constants.ts`；`WeekChart` 不再在组件内读取真实时钟（`WeekDay.isToday` 由 shared 计算）；`PetView` 不再硬编码提醒默认值；`TrackerService` 复用 shared 的 `snoozeReminder`/`dismissReminder`；迁移 v3 增加 `isApplied` 钩子保证幂等；边界守卫补上动态 `import()`/`require()`；单击测试改用虚拟时间并新增双击窗口边界用例；`schema_migrations` 建表语句移入 `schema.ts`（`SCHEMA_MIGRATIONS_SQL`）；修正文档中的分支名、迁移版本、阅读顺序、Git 现状与过时待办
- Git 历史清理（2026-12-25）：`project` 分支由 19 个提交重写为 13 个（保留合并结构），作者/提交者全部为 noreply；`.codebuddy/plans/*.md` 与误建的 `git push` 从历史移除；历史文件内容中的个人邮箱替换为 noreply；本地对象库清理后扫描无个人邮箱残留。**远程 `origin/project` 待用户强制推送一次**
- 桌面同步（2026-12-25）：`C:\Users\DELL\Desktop\喵时` 的 `resources\app\out` 与 `package.json` 更新为最新包，`data\` 保留，exe 哈希一致；新包的 Windows 异机冒烟与 E2E **本次未执行**，需在 Windows 真机补做
- 本次补充（2026-12-24）：自动化 E2E 与 `verify:full`、exe 文件图标、`miao-time.sql` 导出校验、`考试.md`、同学解压试用说明（[`classmate-trial.md`](classmate-trial.md)）、要求核对清单（[`assignment-checklist.md`](assignment-checklist.md)）、文档同步；晚间三项修复（开机自启默认开启、便携数据目录与连续计时继承、统计/设置窗口互斥切换）；清理误合并进仓库的另一个项目文件（`app/`、`lib/`、`public/`、`deploy/`、`next.config.ts` 等 31 个，并将 `.codebuddy/` 从索引移除保留本地）；形象切换（力猫/萌猫/呆猫，按钮与卡片标题均为「形象切换」）与底部计时器兜底拖拽

## 5. 仍需人工确认 / 待办

- 锁屏/休眠期间不补计、系统通知展示、开机自启、提醒声音、多显示器下自由拖拽负坐标等依赖真实桌面交互的项目，按 [`test-plan.md`](test-plan.md) 第 4 节清单逐项确认
- 同学解压试用：按 [`classmate-trial.md`](classmate-trial.md) 把最新 zip 发给同学试一次并补全记录（尚未记录）
- `npm run test:e2e` 历史记录曾在 WSLg + Linux Electron 通过；2026-12-25 复跑因临时运行库缺失未启动，需在 Windows 真机或补齐 Linux 运行库后再运行并留记录
- 2026-12-25 新包：Windows 异机冒烟（中文/空格目录 + 全新 `--user-data-dir`）与桌面实机 `--smoke-test` 尚未执行，需在 Windows 真机补做并回填 `docs/test-plan.md`
- **推送重写后的历史**：`git push --force origin project`（需 GitHub 用户名 + PAT；远程仍为旧历史，本地无凭据无法自动推送），推送后 `git fetch origin project`
- Git：当前分支 `project`（本地 `origin/*` 跟踪引用已随清理删除，首次推送用 `git push --force origin project`）；2026-12-24 晚间修复、误合并文件清理、形象与外观改动、文档改动以及 2026-12-25 的 Review 修正**均尚未提交**（用户确认后再提交；提交后用常规 `git push origin project`）
- 可选扩展（按应用统计、历史详情/每日目标/成就、安装器）：用户明确 2026-12-24 因时间原因本轮不做

## 6. 下一步可选扩展

1. 按应用统计使用时长（新增 migration version 4 与 `app_usage_daily` 表）
2. 统计历史详情页 / 每日目标 / 成就
3. 桌面快捷方式安装器或单文件 NSIS 安装包（当前为绿色便携版）

## 7. 文档索引

- [`README.md`](../README.md)：项目介绍、截图、运行交付、开发与常见问题
- [`session-2026-12-25.md`](session-2026-12-25.md)：2026-12-25 会话逐轮记录（规范 Review 修正、Git 历史清理、重新打包与桌面同步、E2E 说明、遗留事项）
- [`session-2026-12-24.md`](session-2026-12-24.md)：2026-12-24 会话逐轮记录（请求、处理、验证、最新产物与遗留事项）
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
