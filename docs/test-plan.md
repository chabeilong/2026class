# 喵时 · 测试计划与验证清单

> 最后更新：2026-12-25（按评分标准复核并重新执行验证）

## 1. 自动化测试分层

当前共 **21 个测试文件、132 条测试**，由 `npm run test` 执行：

| 层级           | 文件                                                                                                                                                                                                        | 内容                                                                                                                                                                                                                                                                                                                        |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 纯逻辑单测     | `stats.test.ts`、`tracker-core.test.ts`、`reminder-core.test.ts`、`schemas.test.ts`、`format.test.ts`、`dialogues.test.ts`、`drag.test.ts`、`pet-drag.test.ts`、`timer-loop.test.ts`、`window-flow.test.ts` | 日期键与周一至周日范围、活跃采样与锁屏/休眠/resume 钳制、跨天切日期、提醒状态机与稍后提醒、Zod 校验边界、时长格式化、台词冷却、自由拖拽坐标（无边界约束/负坐标）、统计/设置窗口互斥与返回重开规则                                                                                                                           |
| 数据层集成     | `db.persistence.test.ts`、`db.repository.test.ts`、`data-path.test.ts`                                                                                                                                      | 真实 sql.js：迁移 v1/v2/v3 幂等与旧库兼容（自动开启默认开机自启、旧库补充默认形象 orange）、6 张表（含 `runtime_state`）、`usage_daily` 原子累加、`reminder_log`、`app_settings`（含 `pet_appearance`）、`window_state` 任意坐标、`runtime_state` 读写、损坏库 `.bak` 备份重建、便携数据路径解析与旧库迁移                  |
| 主进程服务集成 | `tracker-service.test.ts`、`tracker-restart.test.ts`、`boundaries.test.ts`、`tray-template.test.ts`                                                                                                         | 假时钟/假 powerMonitor 模拟 45 分钟提醒、空闲/锁屏/休眠不计时、跨午夜新日期；关闭重开后按真实时间扣减倒计时（含 43′27″→5 分钟后 38′27″ 场景与跨周期顺延）；目录分层边界守卫；托盘菜单动作                                                                                                                                   |
| 组件与界面     | `ui.pet.test.tsx`、`ui.dashboard.test.tsx`、`ui.settings.test.tsx`、`preview-bridge.test.ts`                                                                                                                | 小猫悬停信息、单击台词、双击打开统计、300ms 间隔双击回归、自由拖拽、提醒气泡按钮；统计四卡/图表历史/暂停空状态/返回；设置滑杆开关/保存/恢复默认/返回/开机自启默认开启；预览导航栈                                                                                                                                           |
| 浏览器视觉走查 | `docs/screenshots/`                                                                                                                                                                                         | playwright-cli 驱动 Chromium 打开三视图，1280×900、640×1000 窄窗、340×400 宠物窗截图，检查控制台无错误                                                                                                                                                                                                                      |
| 端到端自动化   | `e2e/app.e2e.mjs`（`npm run test:e2e`）                                                                                                                                                                     | playwright-core 驱动真实 Electron（隔离 `--user-data-dir`）：启动 → 单击台词 → 双击统计四卡 → **形象切换卡片切换呆猫并实时生效** → **点击设置后统计窗关闭**、设置保存 → **设置返回后重新打开统计窗** → 统计返回后小猫仍打开 → 退出后校验 SQLite（6 表、迁移 [1,2,3]、默认开机自启 1、形象 black、保存值、runtime_state 行） |

门禁：`npm run verify` 依次执行 `lint` → `format:check` → `typecheck` → `test` → `build`，2026-12-25 重新执行全部通过。
`npm run test:e2e` 先执行 build 再跑 E2E；`npm run verify:full` = verify + E2E。历史记录显示 2026-12-24 曾在 WSLg + Linux Electron 通过（需临时补齐 `libnspr4`/`libnss3`/`libasound2` 系统库）。2026-12-25 复跑时临时库已清理，Electron 在启动前因缺库退出，本次不记为 E2E 通过。

## 2. 便携打包流程

```bash
npm run pack:win                    # 构建 + 图标 + Electron win32-x64 + 组装 + exe 图标 + 压缩（排除 data/）
npm run pack:win -- --skip-build    # 复用已有 out/ 重新组装与压缩
node scripts/gen-icons.mjs          # 仅重新生成图标资源
```

产物：

- 免安装目录：`release/MiaoTime-win32-x64/`（`MiaoTime.exe` + Electron 运行时 + `resources/app` + `使用说明.txt`；用户数据在 exe 同级 `data/`）
- 压缩包：`release/MiaoTime-win32-x64.zip`（根目录即 `MiaoTime.exe`，**不包含 `data/`**）
- 校验文件：`release/MiaoTime-win32-x64.zip.sha256`

打包脚本要点：

- 目标 `win32-x64`，Electron 版本跟随 `node_modules/electron`（45.8.2），缓存 `release/.cache/`
- 运行时只保留 `sql.js`（`sql-wasm.js` + `sql-wasm.wasm`）与 `zod`；`playwright-core`/`resedit` 仅 devDependency
- `resedit` 在打包时把 `resources/icon.ico` 写入 `MiaoTime.exe` 图标资源
- 资源路径相对化（`__dirname`/`app.getAppPath()`/`process.resourcesPath`），不写死盘符/用户名
- 数据路径：`--user-data-dir` 覆盖优先；打包版默认 `exe目录/data/miao-time.db`（不可写回退 `%APPDATA%\miao-time`；首次自动迁移旧 AppData 数据库）；zip 排除 `data`
- 已存在便携目录时复用 Electron 运行时、仅更新 `resources/app`（避免大批量删除文件）
- 测试参数：`--user-data-dir=<路径>`；`--smoke-test` 启动 2 秒后自动退出

## 3. 异机模拟冒烟记录

### 2026-12-25（规范 Review 修正 + `schema_migrations` 移入 `schema.ts` 后的最终包）

| 检查项     | 结果                                                                                                                                                                                                  |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| zip        | 681 个文件，168.7 MiB；SHA256 `fd94d0628143106a06c54e668f9e10d31c7f6ac0c44289dd6ee6bb79ca21a160`；Python `zipfile.testzip()` 通过，zip 内无 `data/` 目录（同日稍早的 `632063b9…` 为中间包，已被取代） |
| exe        | SHA256 `8d062bef7b863862690d73d7db74d834dd4b67a080ae4f7034a7654627584ea2`（与 12-24 一致：Electron 运行时与图标未变）                                                                                 |
| 包内容     | `resources/app/out` 已包含本次修正（渲染层 `isToday`、主进程迁移 `isApplied` 与 `SCHEMA_MIGRATIONS_SQL`）                                                                                             |
| 桌面同步   | `C:\Users\DELL\Desktop\喵时\resources\app\out` 与 `package.json` 已更新为同一份内容，`data\miao-time.db` 保留，exe 哈希一致；渲染层资源哈希与 `release/` 一致                                         |
| 自动化门禁 | `npm run verify` 通过：lint / format:check / typecheck / 21 文件 132 条测试 / build                                                                                                                   |
| 尚未执行   | Windows 异机冒烟（中文/空格目录 + 全新 `--user-data-dir`）、桌面 `--smoke-test` 与 Electron E2E，需在 Windows 真机补做并回填本节                                                                      |

> E2E 说明：`e2e/app.e2e.mjs` 用 playwright-core 启动真实 Electron 窗口走完整流程（单击台词 → 双击统计 → 形象切换 → 设置保存 → 窗口互斥与返回 → 关闭后校验 sqlite），`npm run test:e2e` / `npm run verify:full` 执行。只要本机有图形桌面与 Electron 系统库即可（Windows 真机、或 WSLg + Linux Electron 补库后），不限定真机；不跑的影响是本轮打包后的真实窗口/IPC/落盘流程没有机器化通过记录，需依赖人工点击验证，窗口切换、IPC、迁移类改动回归风险更高。

### 2026-12-24 晚间（三项修复后的包）

| 检查项                          | 结果                                                                                                                                                                                                                                                                                                         |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 当时 zip（已被 12-25 的包取代） | 681 个文件，168.6 MiB；SHA256 `bee29575ff3082af84c4c4e44073ab93dd4fce95760c61c416f9491e2efdc192`；zip 内无 `data/` 目录                                                                                                                                                                                      |
| 当时 exe                        | SHA256 `8d062bef7b863862690d73d7db74d834dd4b67a080ae4f7034a7654627584ea2`；resedit 确认已写入自定义图标（id 1 / lang 1033 / 4 个图标）                                                                                                                                                                       |
| 便携数据与旧库迁移              | 在 Windows 实际运行 `release/.../MiaoTime.exe --smoke-test`（无 `--user-data-dir`）：日志显示「已把旧数据库迁移到便携数据目录」；生成 `release/MiaoTime-win32-x64/data/miao-time.db`；库内迁移版本 `[1,2,3]`、6 张表（含 `runtime_state`、`pet_appearance`）、`launch_at_login=1`，旧 `usage_daily` 统计保留 |
| 开机自启注册                    | 日志输出「已开启开机自启」；检查 Windows 注册表 `HKCU\...\Run` 存在 `com.chabeilong.miaotime = "F:\...\release\MiaoTime-win32-x64\MiaoTime.exe"`                                                                                                                                                             |
| 窗口切换 E2E                    | `node e2e/app.e2e.mjs`（WSLg + Linux Electron）通过：统计打开设置后统计窗关闭、设置页返回后重新打开统计面板、统计返回后小猫仍打开；主进程与渲染层校验通过                                                                                                                                                    |
| 当时自动化门禁                  | `npm run verify` 通过：lint / format:check / typecheck / 21 文件 117 条测试 / build（12-24 当时数值）                                                                                                                                                                                                        |

### 2026-12-23（首次打包，功能与交互完整冒烟）

| 检查项             | 结果                                                                                                                         |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| zip 完整性/结构    | 681 文件，168.7 MiB；含 `MiaoTime.exe`、`使用说明.txt`、`resources/app`、`sql-wasm.wasm`、`zod`、图标；无 `default_app.asar` |
| Windows 自带解压   | PowerShell `Expand-Archive` 解压到含中文/空格目录成功                                                                        |
| 中文/空格路径启动  | 解压到 `教师电脑 测试\喵时 便携版` + 全新数据目录启动成功，日志「喵时已启动」并自动退出（exit 0）                            |
| 真实双击与统计渲染 | CDP 模拟真实双击小猫（间隔 220ms），统计面板完整渲染四卡/图表/历史；英文路径、中文空格路径、真实用户数据目录均通过           |
| 空白兜底           | `index.html` 加载占位与错误提示、`AppErrorBoundary`、窗口 `ready-to-show` 后显示、`did-fail-load` 自动重试一次               |

> 开发机说明：当前开发环境通过工具启动的部分 Windows 子进程带进程级 `ELECTRON_RUN_AS_NODE=1`（仅进程级、未写入用户/系统环境变量），冒烟时在 PowerShell 中清除该变量；正常双击不受影响。

## 4. Windows 人工验证清单（提交前逐项勾选）

### 交付与启动

- [ ] 将 `release/MiaoTime-win32-x64.zip` 完整解压到 Windows 10/11 x64 任意目录后再运行，不要直接在压缩包内双击
- [ ] 双击 `MiaoTime.exe` 能启动；SmartScreen 时点「更多信息」→「仍要运行」；无需 Node.js / 数据库；断网可用
- [ ] 路径含中文与空格（如 `教师电脑 测试\喵时 便携版`）可运行；重复启动只保留一个实例
- [ ] 资源管理器/任务栏中 `MiaoTime.exe` 显示自定义小猫图标；exe 同级自动生成 `data\miao-time.db`
- [ ] 开机自启默认开启（设置页开关为开；登录 Windows 后自动启动；关闭开关保存后重启系统不再自动启动）

### 小猫悬浮窗与交互

- [ ] 透明无边框置顶悬浮、任务栏不显示普通窗、托盘与窗口使用小猫图标
- [ ] 单击弹出随机台词气泡 + 开心表情（冷却）；双击（约 200–400ms）稳定打开统计且不误触发单击台词；悬停/右键菜单正常
- [ ] 自由拖拽无边界约束（含负坐标/多显示器），松手保存；重启恢复；托盘「重置宠物位置」可找回
- [ ] 透明区域可点击穿透，小猫可见区域可点击/拖拽

### 统计、设置与持久化

- [ ] 今日活跃与本周统计随使用递增；空闲超阈值暂停累计；锁屏/休眠不计时、唤醒不补计
- [ ] 跨天自动新日期；昨日/本周历史记录在重启（尤其电脑重启环境还原后）仍保留（数据在 `data\miao-time.db`）
- [ ] 退出后重新打开：今日活跃时长保留；连续活跃/倒计时按真实时间延续（退出时剩余 43′27″，关闭 5 分钟后重开应为 38′27″；关闭时间跨过提醒周期则按周期顺延）；运行中空闲/锁屏按「离开后重置连续活跃」规则归零
- [ ] 统计面板显示四卡、周柱状图、最近 7 天记录；点击「设置」时统计面板关闭、只显示设置页；设置页点击「返回」重新打开统计面板；统计面板点击「返回」回到小猫
- [ ] 设置保存提示、重启保留、恢复默认可用；数据库损坏 `.bak` 重建

### 提醒与托盘

- [ ] 连续活跃达到提醒间隔触发系统通知「喵时提醒」+ 举牌气泡；稍后提醒/知道啦生效并记录次数
- [ ] 离开达到重置时长后连续活跃归零
- [ ] 开机自启、始终置顶、提醒声音、暂停统计按设置生效
- [ ] 托盘菜单：打开统计/设置、暂停恢复、显示/隐藏、重置位置、退出均可用

## 5. 每次改动后的回归步骤

1. `npm run verify:full` 全部通过（verify + E2E；无图形环境可分别运行 verify 与 test:e2e）
2. `npm run pack:win` 重新生成 `release/MiaoTime-win32-x64/` 与 zip（会自动排除 `data/`）
3. 按第 3 节在含中文/空格的目录 + 全新数据目录重新冒烟（注意先退出正在运行的 MiaoTime，避免 exe 被占用）
4. 记录新的 zip SHA256，并在 Windows 上过一遍第 4 节人工清单
