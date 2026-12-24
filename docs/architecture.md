# 喵时 · 架构与分层设计

> 最后更新：2026-12-25
> 对应代码：`src/main`、`src/preload`、`src/renderer`、`src/shared`、`scripts/`

## 1. 架构选型

| 方案                               | 结论       | 原因                                                                                                                                             |
| ---------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Web 网站                           | 不采用     | 无法实现透明置顶悬浮窗、托盘、系统通知、整机空闲检测与开机自启                                                                                   |
| Tauri v2                           | 备选不采用 | `.exe` 体积小，但需要 Rust / MSVC 工具链，WSL 跨平台构建风险高，一周内交付风险大                                                                 |
| Nginx + NestJS/MySQL（旧项目方案） | 不采用     | 桌面宠物是单机应用，不需要服务端与多用户数据库；套用会增加进程与启动开销                                                                         |
| **Electron 45.8.2**                | **采用**   | React/TS 经验直接复用；透明窗、置顶、托盘、通知、`powerMonitor`、自启、`app.setLoginUserModelId` 等开箱即用；可用纯 Node 脚本组装便携 exe 与 zip |

技术栈：Electron 45.8.2 + React 19 + Vite 5 + TypeScript 5（strict）+ Tailwind CSS 3.4.17 + Radix Slider/Switch + lucide-react + recharts + Zod + sql.js（SQLite WASM）。

## 2. 三进程架构

```text
┌──────────────────── Renderer（React 19 + Vite 5 + Tailwind）────────────────────┐
│  #/pet 宠物悬浮窗   #/dashboard 统计面板   #/settings 设置窗口                  │
│  只做展示与交互；不直接访问 Node / Electron / 文件系统                          │
└───────────────────────────────┬─────────────────────────────────────────────────┘
                                │ window.miao（contextBridge 白名单 API）
┌──────────────────── Preload（sandbox: true）───────────────────────────────────┐
│  仅做类型化 IPC 转发；contextIsolation: true / nodeIntegration: false          │
└───────────────────────────────┬─────────────────────────────────────────────────┘
                                │ IPC（Zod 校验入参）
┌──────────────────── Main（Electron 主进程 / Node.js）──────────────────────────┐
│  index.ts 装配 → windows / tray / ipc / pet-drag / timer-loop / auto-launch   │
│  TrackerService（采样、提醒调度、持久化）→ shared 纯逻辑 → MiaoRepository      │
│  系统能力：BrowserWindow、Tray、Notification、powerMonitor、loginItemSettings │
└───────────────────────────────┬─────────────────────────────────────────────────┘
                                │
                       SQLite（sql.js WASM）文件：打包版默认 exe 同级 data/miao-time.db
                       （不可写时回退 userData/miao-time.db；--user-data-dir 可覆盖）
```

### 安全与窗口约束

- `contextIsolation: true`、`nodeIntegration: false`、`sandbox: true`
- 渲染层不加载任何远程页面与 CDN，完全离线
- IPC 参数：`parseSettings`、`dragStartPayloadSchema`、布尔校验，其它非法载荷直接抛错
- 单实例锁：`app.requestSingleInstanceLock()`，重复启动仅唤起已有实例宠物窗
- `app.setAppUserModelId(APP_ID)` 支持 Windows 通知；开机自启仅在 `win32 && app.isPackaged` 生效，使用 `app.setLoginItemSettings({ openAtLogin, path: process.execPath })`；默认开启（迁移 v2 将旧库默认值一并调整为 1）
- 数据路径解析（`src/main/data-path.ts`）：`--user-data-dir` 覆盖优先；打包版优先使用 `dirname(execPath)/data/miao-time.db`（便携持久化，避免环境还原 C 盘 AppData 导致历史丢失）；exe 目录不可写时自动回退 `app.getPath('userData')/miao-time.db`；首次使用便携目录时自动复制旧 AppData 数据库并记录日志
- 支持启动参数 `--user-data-dir=<路径>` 覆盖数据目录；`--smoke-test` 启动完成后 2 秒自动退出，用于冒烟

### 窗口模型

| 路由          | 窗口                             | 特性                                                                                                          |
| ------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `#/pet`       | 宠物窗 340×400                   | `transparent`、`frame: false`、`alwaysOnTop`、`skipTaskbar`、`resizable: false`、`backgroundColor: #00000000` |
| `#/dashboard` | 统计面板 920×800（最小 760×620） | 常规窗口、奶油背景、含返回键                                                                                  |
| `#/settings`  | 设置窗口 720×800（最小 640×640） | 常规窗口、底部固定操作条、含返回键                                                                            |

窗口加载与容错：

- 开发模式优先加载 `ELECTRON_RENDERER_URL#/<route>`；打包模式 `loadFile(index.html, { hash: '/<route>' })`
- 统计/设置窗口仅在 `ready-to-show` 后显示；加载中重复触发打开不会提前 `show()` 出空白窗
- `did-fail-load`（主框架且非 ERR_ABORTED）记录日志并自动重试一次
- 渲染层 `index.html` 内置 `.boot-placeholder` 加载占位与资源加载失败提示；`AppErrorBoundary` 捕获渲染异常并提供「重新加载」按钮
- 返回键与窗口切换：`window:open-settings` 会携带调用方窗口；从统计面板打开设置时**先关闭统计面板**，只保留设置窗口；`window:go-back` 在设置窗口点击「返回」时关闭设置并**重新打开统计面板**（仅当是从统计面板进入时；从托盘直接打开设置则返回后回到小猫桌面）；从统计面板点击「返回」关闭统计；普通关闭按钮不重开统计；应用退出时 `markQuitting()` 阻止窗口重开。逻辑由 `src/main/window-flow.ts` 的纯函数 `planSettingsOpen` / `shouldReopenDashboardAfterSettingsClose` 与 `WindowManager` 实现。浏览器预览保持导航栈（设置→统计→小猫）。

## 3. 程序分层与单向依赖

```text
src/
├── main/
│   ├── index.ts            # bootstrap：数据库 → 窗口 → 服务 → 托盘 → IPC → 采样循环
│   ├── windows.ts          # WindowManager：三窗口生命周期、就绪显示、加载重试
│   ├── tray.ts / tray-template.ts # 托盘图标与纯函数菜单模板
│   ├── ipc.ts              # IPC 路由，只解析/校验与转发
│   ├── pet-drag.ts         # 自由拖拽控制器（16ms 定时器）
│   ├── services/tracker-service.ts # 活跃采样、连续活跃、提醒状态机、持久化
│   ├── db/schema.ts / migrate.ts / client.ts / repository.ts
│   ├── auto-launch.ts / timer-loop.ts / logger.ts
├── preload/index.ts        # window.miao 白名单 API
├── renderer/src/
│   ├── views/              # PetView / DashboardView / SettingsView
│   ├── components/         # CatSprite、PetCatButton、SpeechBubble、WeekChart、BackButton、AppErrorBoundary 等
│   ├── hooks/              # useTracker / useHistory / useSettings / usePetDrag / usePetDialogue
│   └── lib/                # bridge（含预览降级与导航栈）、routing、sound、utils
└── shared/                 # 纯逻辑：constants、types、channels、bridge-types、schemas、
                            # stats、tracker-core、reminder-core、drag、format、dialogues
```

依赖方向严格单向：

```text
views/components/hooks → lib/bridge(window.miao) → preload → ipc → services → shared 纯逻辑 → repository → sql.js
```

边界守卫：

- `src/shared/**` 禁止 import `electron`、`react`、`node:*`、`fs`、`path`，必须保持纯函数/类型
- `src/renderer/**` 禁止 import `electron`、`node:*`、`fs`、`path`、`src/main/**`
- `src/main/**`、`src/preload/**` 禁止 import `src/renderer/**`、`react`
- 规则由 `eslint.config.mjs` 的 `no-restricted-imports` 与 `tests/boundaries.test.ts` 共同守卫
- 每个文件 ≤ 300 行、复杂度 ≤ 20、禁止 `any`、强制 `import type`

## 4. IPC 与桥接契约

`src/shared/channels.ts`：

| 频道                                                                     | 方向                   | 作用                               |
| ------------------------------------------------------------------------ | ---------------------- | ---------------------------------- |
| `app:ping`                                                               | invoke                 | 应用状态/版本探测                  |
| `tracker:get-snapshot` / `tracker:snapshot`                              | invoke / main→renderer | 读取与广播统计快照                 |
| `stats:get-history`                                                      | invoke                 | 读取最近 7 天历史                  |
| `settings:get` / `settings:save` / `settings:reset` / `settings:updated` | invoke / broadcast     | 读取、校验保存、恢复默认、广播设置 |
| `pet:drag-start` / `pet:drag-end`                                        | invoke                 | 自由拖拽开始/结束                  |
| `pet:set-ignore-mouse-events`                                            | invoke                 | 透明区域点击穿透开关               |
| `pet:show-context-menu`                                                  | invoke                 | 弹出小猫右键菜单                   |
| `window:open-dashboard` / `window:open-settings` / `window:go-back`      | invoke                 | 打开统计/设置窗、返回              |
| `reminder:snooze` / `reminder:dismiss`                                   | invoke                 | 稍后提醒 / 知道啦                  |

`window.miao` 接口定义见 `src/shared/bridge-types.ts`；浏览器预览无 `window.miao` 时由 `src/renderer/src/lib/bridge.ts` 提供 mock 快照、历史与降级导航（内存 routeStack：设置→统计→小猫）。

## 5. 自由拖拽设计（无屏幕边界约束）

目标：鼠标把猫拖到哪里，猫就停在哪里，不做任何屏幕工作区、多显示器范围的钳制（允许负坐标）。

流程：

1. 小猫可见按钮 `pointerdown`（仅左键）：`preventDefault()`、记录 `pointerId`、指针坐标 `(clientX, clientY)` 并 `setPointerCapture`；底部计时器进度环也接入同一套拖拽事件（`clicksEnabled: false`，只拖动不触发单击/双击），作为小猫被拖到屏幕上边缘外时的兜底把手
2. `pointermove` 位移超过 `DRAG_THRESHOLD_PX = 4`：进入拖拽态，清空单击/双击计时；调用 `bridge.dragStart({ offsetX, offsetY })`（按下瞬间在窗口内的偏移）
3. 主进程 `PetDragController.start(payload)`：启动约 16ms 定时器，读取 `screen.getCursorScreenPoint()`，执行 `window.setPosition(cursor.x - offsetX, cursor.y - offsetY)`，**不做任何边界钳制**；同时临时关闭点击穿透
4. `pointerup` / `pointercancel`：调用 `bridge.dragEnd()`；主进程停止定时器，将当前窗口位置原样写入 `window_state(x, y)` 并 flush
5. 启动恢复：读取 `window_state`，存在则直接按保存坐标 `setPosition`（即使坐标在屏幕外也原样恢复）；不存在则使用主显示器工作区右下角默认位置并持久化
6. 兜底：托盘菜单「重置宠物位置」把宠物窗移回主显示器工作区右下角并写回数据库；这是唯一的位置修正入口

点击与双击时序（`usePetDrag`）：

- `DOUBLE_CLICK_WINDOW_MS = 500`：两次 `pointerup` 间隔 ≤ 500ms 判定双击并打开统计面板
- `SINGLE_CLICK_DELAY_MS = 520`：单击后延迟 520ms 触发随机台词，且延迟必须大于双击窗口，保证真实用户双击不会被单击计时器抢先重置
- 双击时清除待触发单击计时器；拖拽后松手不触发点击
- 单击台词随机抽取并带 2 秒冷却（`DIALOGUE_COOLDOWN_MS`）

透明区域穿透：

- 渲染层监听 `pointermove`，`document.elementFromPoint` 判断是否命中 `[data-pet-hit="true"]`
- 未命中调用 `bridge.setIgnoreMouseEvents(true)`（主进程 `setIgnoreMouseEvents(true, { forward: true })`），命中则关闭穿透
- 小猫可见按钮与底部计时器进度环 `data-pet-hit="true"`，气泡按钮可点击区域由 DOM 命中

## 6. 采样、提醒与持久化

常量（`src/shared/constants.ts`）：

- `TICK_MS = 5000`，`SAVE_INTERVAL_MS = 60000`，`MAX_DELTA_MS = 15000`（`TICK_MS * 3`）
- 屏幕亮着（未锁屏、未休眠、未暂停）即计入活跃时长，不再使用 60 秒空闲阈值；空闲重置默认 300 秒（可调 60–3600，用户可设为 8 分钟），提醒间隔默认 45 分钟（10–180），稍后提醒默认 5 分钟（1–60）
- 范围：`pet_scale` 0.5–2；提示音 10 秒间隔，提醒气泡超时 60 秒

流程：

1. `startTimerLoop` 每 5 秒调用 `TrackerService.sample(now)`，其余秒调用 `emitSnapshot(now)` 广播倒计时
2. 未锁屏、未休眠、未暂停（屏幕亮着）→ 累加 `min(delta, MAX_DELTA_MS)` 到今日 `usage_daily` 与连续活跃，与鼠标键盘空闲时长无关
3. 监听 `lock-screen`、`unlock-screen`、`suspend`、`resume`：事件时暂停/重置时间戳；恢复时重置时间戳避免补计离开时长
4. 连续活跃达到提醒间隔 → 触发一次：系统 `Notification`（标题「喵时提醒」）+ 广播 `petState: 'reminding'` + 记录 `reminder_log(shown)`；随后重置连续计时
5. 稍后提醒：推迟 `snoozeMinutes` 并记录 `snoozed`；知道啦：连续活跃归零、记录 `dismissed`
6. 空闲达到 `idleResetSeconds` → 仅连续活跃归零（活跃时长仍继续累计）；暂停统计时不计时并冻结连续活跃与稍后提醒，恢复时弹出「是否继续上次的时间？」（是：接着暂停前剩余时间继续；否：重新计时归零），设置页与托盘恢复共用同一流程
7. 跨天：`date_key` 按本地日期变化自动写入新行；每 60 秒与退出（`before-quit`）flush 数据库
8. 计时继承：今日活跃时长在启动时从 `usage_daily` 读回；当前连续活跃秒数与最近 flush 时间写入 `runtime_state`。重启时按真实世界时间连续计算：`total = continuous_active_seconds + (now - updated_at)/1000`，再对 `reminderMinutes * 60` 取模作为连续活跃秒数，从而关闭应用期间倒计时照常流逝并扣除（例如退出时剩余 43′27″，关闭 5 分钟后重开显示 38′27″；跨过完整提醒周期则按周期顺延）。应用运行中空闲达到 `idleResetSeconds`、锁屏/休眠/暂停仍会清零并立即落盘。

### 端到端测试

- `e2e/app.e2e.mjs`（`npm run test:e2e`）：在隔离 `--user-data-dir` 下启动真实 Electron，验证小猫台词、双击打开统计、形象切换卡片切换呆猫并实时生效、从统计打开设置后统计窗关闭、设置保存、设置返回后重新打开统计面板、统计返回后小猫仍在、退出后校验 SQLite（6 张表、迁移版本 3、默认开机自启、保存形象与设置）
- `npm run verify:full` = `verify` + `test:e2e`

## 7. 界面与交互设计

- 视觉风格：手绘贴纸风；奶油画纸底 `#FFF8EC`、墨色粗描边 `#2B2A33`、硬偏移投影、圆角贴纸标签；主色橘 `#FF9A5C`、暖黄 `#FFD166`、粉 `#FF7A90`、薄荷 `#6FC7B8`
- 字体：`Nunito, PingFang SC, Microsoft YaHei, Noto Sans CJK SC, WenQuanYi Micro Hei, sans-serif`，离线系统回退
- 宠物窗：SVG 橘白小猫（圆脸、大眼睛、腮红、摇摆尾巴）+ CSS 动画（呼吸/眨眼/开心/困倦/举牌）；下方进度环显示下次休息倒计时；悬停信息、单击台词、双击统计、右键菜单、提醒气泡含按钮
- 统计面板：四张数据卡片、本周周一至周日柱状图（今日橘色高亮，其余暖黄/薄荷）、最近 7 天记录、空状态引导、左上角返回、右上角设置与状态胶囊
- 设置窗口：三组卡片（休息提醒 / 活跃判定 / 外观与行为）、4 个滑杆、4 个开关、底部固定操作条（恢复默认/保存设置）与轻提示
- 无障碍：真实 `<button>`/`<input>`/`role=switch`/`aria-label`/焦点环/键盘可操作；图表使用 SVG 文本与可见图例

## 8. 打包架构

```text
npm run pack:win
  → electron-vite build（out/main、out/preload、out/renderer）
  → scripts/gen-icons.mjs（resources/tray.png、icon.png、icon.ico）
  → 读取 node_modules/electron/package.json 版本（45.8.2）
  → 下载/复用 release/.cache/electron-v<版本>-win32-x64.zip
  → 解压 → 组装 release/MiaoTime-win32-x64/
       MiaoTime.exe（重命名自 electron.exe）
  → resedit 将 resources/icon.ico 写入 MiaoTime.exe 图标资源（devDependency，仅打包期使用）
       resources/app/
         package.json（最小启动清单）
         out/（三进程构建产物）
         resources/（图标）
         node_modules/sql.js（package.json + dist/sql-wasm.js + sql-wasm.wasm）
         node_modules/zod（完整包）
       使用说明.txt
  → 纯 Node ZIP 写入器 → release/MiaoTime-win32-x64.zip（根目录即 MiaoTime.exe）
  → SHA256 写入 release/MiaoTime-win32-x64.zip.sha256
```

- 运行时无原生模块、无外部 CDN、无网络下载；Electron 运行时复用已组装版本，重建时只更新 `resources/app`（避免大批量删除已有目录）
- 资源与数据路径：`__dirname` 相对定位 preload/renderer；`app.getAppPath()` 定位图标与 `node_modules/sql.js`；数据优先写 exe 同级 `data/miao-time.db`（`src/main/data-path.ts`，不可写回退 userData）；无写死路径/用户名/盘符
- 兼容中文用户名与含空格/中文路径；zip 使用 UTF-8 文件名标志，Windows 自带解压与 `Expand-Archive` 均可正常解压
- 端到端测试 `e2e/app.e2e.mjs` 使用 playwright-core 驱动真实 Electron 窗口（`npm run test:e2e`）：启动、单击台词、双击统计、形象切换、设置保存、统计/设置窗口互斥与逐级返回、关闭后校验 sqlite；`playwright-core` 与 `resedit` 均为 devDependency，不进入运行时

## 9. 五要素落地位置

| 工程要素      | 代码位置                                                                   | 文档位置                       |
| ------------- | -------------------------------------------------------------------------- | ------------------------------ |
| 架构选型      | Electron 三进程实现、IPC 契约、窗口模型                                    | 本文第 1–4 节                  |
| 数据库设计    | `src/main/db/*`、`src/shared/types.ts`                                     | [`database.md`](database.md)   |
| 程序分层      | 上述目录结构 + ESLint 边界规则 + `tests/boundaries.test.ts`                | 本文第 3 节、`AGENTS.md`       |
| Lint 静态检查 | `eslint.config.mjs`、`.prettierrc`、`tsconfig.*`、`verify` 脚本            | 本文、README、`AGENTS.md`      |
| 自动化测试    | `tests/` 全部测试 + `e2e/app.e2e.mjs`（Electron E2E）+ Playwright 视觉走查 | [`test-plan.md`](test-plan.md) |
