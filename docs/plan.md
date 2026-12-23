# 桌面宠物「喵时」项目规划

> 记录日期：2026-12-18（Plan 模式讨论确认）
> 状态：**方案已确认，尚未开始编码**。此前 2026-12-17 的「实时多人你画我猜网页游戏」方案已作废，以本文为准。
> 本文中技术细节为实现设计，编码时可按实际情况微调，但方向、五要素与跨电脑打包要求不变。

---

## 1. 背景与选型

用户上一项目 `PokerPlayground`（Vite + React + Tailwind 前端，NestJS + TypeORM + MySQL 后端）的工程化风格（类型感知 ESLint、Prettier、`verify` 门禁、Vitest、完整文档流）在新项目延续。

本次目标：做一个**展示作业**，打包提交到教师电脑，必须保证压缩包在其他电脑解压后能直接打开运行。

### 形式：`.exe` 桌面应用（不做 Web）

| 需求                           | Web              | 桌面应用               |
| ------------------------------ | ---------------- | ---------------------- |
| 透明悬浮宠物窗、置顶、点击穿透 | 做不到           | 可以                   |
| 托盘、开机自启、系统通知       | 受限/做不到      | 可以                   |
| 统计整台电脑活跃使用时长       | 只能统计浏览器内 | 可以（`powerMonitor`） |
| 本地数据持久化                 | 受限             | 本地文件即可           |

### 框架：Electron（不选 Tauri）

- Electron：React/TS 直接复用，透明窗/置顶/托盘/通知/空闲检测/自启内置，一周内可完整交付；`@electron/packager` 或下载预编译 win32 包可在 WSL 产出 `.exe`（不依赖 wine）。代价是 `.exe` 约 100MB。
- Tauri：体积小但要 Rust + MSVC 工具链，WSL 跨平台构建困难，一周时间风险高。
- 旧项目 NestJS + MySQL 不搬：桌面宠物是单机应用，不需要服务端与 MySQL。

---

## 2. 产品概述

应用名「**喵时**」。玩家用 Windows 电脑时，一只橘白小猫以透明悬浮窗常驻桌面，陪伴工作学习；自动统计整台电脑今日与本周活跃使用时长，连续使用过久时提醒休息，并提供统计面板与设置。界面为温暖明亮的手绘贴纸风。

### 核心功能

- **桌面小猫悬浮窗**：透明无边框置顶、可拖拽并记住位置、透明区域点击穿透、托盘控制、单实例运行
- **小猫互动**：
  - 单击：随机台词气泡（如「喵～今天也要加油呀」「别摸啦，快去学习！」）+ 开心表情 + 爱心，数秒自动消失，带 2 秒冷却防连点
  - 双击：打开统计面板
  - 悬停：显示今日活跃时长与下次提醒倒计时
  - 右键：菜单（统计 / 设置 / 暂停恢复统计 / 隐藏宠物 / 退出）
  - 连续活跃过久：小猫困倦、打哈欠
  - 休息提醒时：小猫举牌 + 气泡（含「稍后提醒」「知道啦」按钮）+ 系统通知
- **自由拖拽**：按住小猫拖到鼠标所在任意位置，**鼠标把猫拖到哪里猫就停在哪里，不做屏幕边界约束**（支持负坐标/多显示器坐标）；松开保存实际坐标，启动按保存坐标恢复；托盘提供「重置宠物位置」兜底
- **活跃时长统计**：整机活跃（未空闲）时间，按本地日期累计今日，汇总本周周一到周日每日明细与总时长；锁屏、休眠不计时
- **休息提醒**：连续活跃达到设定间隔后触发；支持稍后提醒、知道啦；离开电脑自动重置连续计时；记录今日提醒次数
- **统计面板**：今日活跃、本周累计、当前连续活跃、今日提醒次数、本周每日柱状图、最近历史列表
- **设置**：提醒间隔、稍后提醒时长、空闲重置阈值、宠物大小、置顶、开机自启、提醒声音、暂停统计；恢复默认/保存提示
- **本地数据持久化**：重启后历史不丢失；数据库损坏时备份并回退默认值
- **跨电脑交付**：免安装绿色版 Windows 可执行目录与 zip，Windows 10/11 x64，无需 Node/安装，解压双击 `MiaoTime.exe` 即可运行

---

## 3. 架构选型

### 三进程职责

```text
┌──────── Renderer（React + Vite + Tailwind）────────┐
│ #/pet 宠物窗   #/dashboard 统计窗   #/settings 设置窗  │
│ 只做展示与交互，不计算时长、不判提醒                    │
└──────────────┬─────────────────────────────────────┘
               │ window.miao（contextBridge 白名单 API）
┌──────── Preload ───────────────────────────────────┐
│ 仅类型化转发；contextIsolation: true、nodeIntegration: false、sandbox │
└──────────────┬─────────────────────────────────────┘
               │ IPC（频道 + Zod 入参校验）
┌──────── Main（Electron 主进程 / Node）──────────────┐
│ 入口/窗口/托盘/IPC 控制器 → 服务层 → shared 纯逻辑 → Repository → sql.js │
│ 系统能力：powerMonitor、Notification、Tray、autoLaunch、screen │
└─────────────────────────────────────────────────────┘
```

- **单实例锁**：`app.requestSingleInstanceLock()`，避免重复计时。
- **窗口模型**：一个 Vite 渲染应用按 hash 路由出 `#/pet`、`#/dashboard`、`#/settings`；主进程按需创建窗口。
- **安全**：CSP 禁远程资源、不加载网络页面、IPC 入参 Zod 校验、日志不输出敏感数据。
- **状态校验**：Zod（设置表单与 IPC 载荷）。
- **通信**：typed IPC 契约，preload 只暴露固定频道。

### 技术栈

- Electron（主进程 + preload + renderer，固定版本 + `package-lock.json`）
- TypeScript 5 strict、`noUncheckedIndexedAccess`、禁止 `any`
- React 19 + Vite 5 + Tailwind CSS 3.4.17 + `tailwind-merge` ^2.5.5 + `tailwindcss-animate` ^1.0.7 + PostCSS 8.5 + autoprefixer ^10.4.20
- shadcn 风格本地 Radix 组件、lucide-react 图标、recharts 柱状图
- electron-vite 构建；Vitest + @testing-library/react；类型感知 ESLint 9 flat + Prettier
- sql.js（SQLite WASM，无原生模块）

---

## 4. 数据库设计（SQLite / sql.js）

- 单文件数据库：`app.getPath('userData')/miao-time.db`（不使用原生 `better-sqlite3`，避免跨机 ABI/平台问题）
- 持久化：内存累加，每 60 秒与退出时写入；写入用「临时文件 + rename」原子落盘
- 迁移：启动时幂等执行，`schema_migrations` 记录版本
- 读取失败：损坏文件重命名 `.bak` 并回退默认值重建，不清空用户目录

### 表结构

```sql
-- 迁移记录
CREATE TABLE IF NOT EXISTS schema_migrations (
  version    INTEGER PRIMARY KEY,
  applied_at TEXT NOT NULL
);

-- 每日活跃汇总（核心表；date_key 为本地日期 YYYY-MM-DD）
CREATE TABLE IF NOT EXISTS usage_daily (
  date_key       TEXT PRIMARY KEY,
  active_seconds INTEGER NOT NULL DEFAULT 0 CHECK (active_seconds >= 0),
  reminder_count INTEGER NOT NULL DEFAULT 0 CHECK (reminder_count >= 0),
  updated_at     TEXT NOT NULL
);

-- 提醒事件流水
CREATE TABLE IF NOT EXISTS reminder_log (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  date_key     TEXT NOT NULL,
  triggered_at TEXT NOT NULL,
  action       TEXT NOT NULL CHECK (action IN ('shown', 'snoozed', 'dismissed'))
);
CREATE INDEX IF NOT EXISTS idx_reminder_log_date ON reminder_log(date_key);

-- 设置（单行表，id 恒为 1）
CREATE TABLE IF NOT EXISTS app_settings (
  id                 INTEGER PRIMARY KEY CHECK (id = 1),
  reminder_minutes   INTEGER NOT NULL DEFAULT 45 CHECK (reminder_minutes BETWEEN 10 AND 180),
  snooze_minutes     INTEGER NOT NULL DEFAULT 5 CHECK (snooze_minutes BETWEEN 1 AND 60),
  idle_reset_seconds INTEGER NOT NULL DEFAULT 300 CHECK (idle_reset_seconds BETWEEN 60 AND 3600),
  launch_at_login    INTEGER NOT NULL DEFAULT 0 CHECK (launch_at_login IN (0, 1)),
  always_on_top      INTEGER NOT NULL DEFAULT 1 CHECK (always_on_top IN (0, 1)),
  pet_scale          REAL    NOT NULL DEFAULT 1 CHECK (pet_scale BETWEEN 0.5 AND 2),
  sound_enabled      INTEGER NOT NULL DEFAULT 1 CHECK (sound_enabled IN (0, 1)),
  paused             INTEGER NOT NULL DEFAULT 0 CHECK (paused IN (0, 1)),
  updated_at         TEXT NOT NULL
);

-- 宠物窗口位置（任意整数，允许负坐标）
CREATE TABLE IF NOT EXISTS window_state (
  id         INTEGER PRIMARY KEY CHECK (id = 1),
  x          INTEGER,
  y          INTEGER,
  updated_at TEXT NOT NULL
);
```

### 读写策略

- `usage_daily` 用 `INSERT ... ON CONFLICT(date_key) DO UPDATE SET active_seconds = active_seconds + ?` 原子累加
- 周查询：`WHERE date_key BETWEEN 周一 AND 周日`（固定周一至周日）
- 未来扩展「按应用统计」时新增 `app_usage_daily` 等表，不动现有表

---

## 5. 程序分层

```text
src/
├── main/                    # 主进程
│   ├── index.ts             # 启动装配、单实例
│   ├── windows.ts / tray.ts # 窗口与托盘（含「重置宠物位置」）
│   ├── ipc.ts               # IPC 控制器：只解析参数与转发
│   ├── services/            # TrackerService 等业务服务
│   ├── db/                  # 迁移、sql.js 适配、Repository
│   └── auto-launch.ts       # 开机自启封装
├── preload/                 # contextBridge 暴露 window.miao
├── renderer/src/
│   ├── views/               # PetView / DashboardView / SettingsView
│   ├── components/          # CatSprite、SpeechBubble、WeekChart、UI 原语
│   ├── hooks/               # use-tracker、use-settings、use-drag-pet
│   └── lib/bridge.ts        # window.miao 类型化封装
└── shared/                  # 仅类型/常量/频道/Zod/纯函数
    ├── types.ts / constants.ts / channels.ts / schemas.ts
    ├── stats.ts             # 日期键、本周范围、聚合
    ├── tracker-core.ts      # 采样累加、空闲/锁屏/休眠、跨天
    ├── reminder-core.ts     # 提醒状态机
    ├── format.ts            # 时长格式化
    └── dialogues.ts         # 小猫随机台词
```

**依赖方向（单向）**：`views → bridge → preload → ipc → services → shared 纯逻辑 → repository → sql.js`

**边界硬规则（ESLint no-restricted-imports + 边界单测强制）**

- 渲染层禁止 import `electron`、`node:*`、`fs`、`src/main/**`
- 主进程禁止 import `src/renderer/**` 和 React
- `shared/**` 只放纯函数/类型/常量，禁止 import `electron`、`react`、`fs`
- 业务规则只在 `shared` 与 `main/services`；渲染层不算时长、不判提醒
- 文件 ≤ 300 行、函数复杂度 ≤ 20、禁 `any`、`import type`、文件 `kebab-case` / 组件 `PascalCase` / 函数 `camelCase`

---

## 6. Lint 静态检查

- ESLint 9 flat config + `typescript-eslint` 类型感知（`projectService` + `recommendedTypeChecked` + `stylisticTypeChecked`）
- tsconfig 分治：`tsconfig.node.json`（main/preload/shared）、`tsconfig.web.json`（renderer/shared）、`tsconfig.json` 引用
- 插件：`react`、`react-hooks`、`jsx-a11y`、`react-refresh`、`simple-import-sort`、`eslint-config-prettier`
- 规则：`no-explicit-any: error`、`consistent-type-imports`、`no-floating-promises`、`no-misused-promises`、`no-unused-vars`、`complexity: 20`、`max-depth: 5`、`max-lines: 300`、命名规范、目录导入边界
- Prettier 管理格式（`format:check` 独立门禁）
- 脚本：`lint`、`lint:fix`、`format`、`format:check`、`typecheck`、`test`、`test:coverage`、`build`、`pack:win`、`verify`（lint → format:check → typecheck → test → build）

---

## 7. 自动化测试

- **纯逻辑单测（Vitest，核心分支覆盖 > 90%）**：
  - `stats`：本地日期键、周一至周日范围、跨天/跨月/跨年、未来日期为空
  - `tracker-core`：活跃累加、空闲阈值、锁屏/休眠暂停、resume 后 delta 钳制（`TICK_MS*3`）、跨天切换
  - `reminder-core`：触发、触发后重置、snooze、空闲重置连续计时、暂停统计
  - `schemas`：设置边界与非法 IPC 载荷
  - `format`：0 秒、59 秒、小时、超 24 小时
  - `dialogues`：随机台词与冷却
  - 拖拽坐标计算：无边界约束、负坐标/跨屏坐标、偏移量
- **数据层集成**：临时/内存 sql.js，迁移幂等、upsert 累加、周查询、`reminder_log`、设置读写、`window_state` 任意坐标保存/恢复、损坏文件备份回退
- **主进程服务集成**：`TrackerService` 注入假 `powerMonitor`、假时钟 + `vi.useFakeTimers`，模拟 45 分钟活跃触发提醒、空闲/锁屏/休眠不计时、跨午夜新 `date_key`、拖拽序列
- **UI**：@testing-library/react + mock `window.miao` 测统计卡片、设置表单、气泡按钮
- **视觉走查**：playwright-cli 打开渲染层三视图，桌面与窄窗截图检查并修复
- **异机打包验证**：脚本校验 zip 结构，解压到带中文与空格的新目录，用全新 `--user-data-dir` 经 `cmd.exe` 启动 exe 冒烟；Windows 人工验证清单写入 `docs/test-plan.md`
- 测试文件 `tests/*.test.ts`，全部纳入 `verify`

---

## 8. 自由拖拽实现方案

- 渲染层在小猫可见区域 `pointerdown` 时发送 `pet:drag-start`（携带鼠标在窗口内偏移 `offsetX`、`offsetY`）；`pointerup`/`pointercancel` 发送 `pet:drag-end`
- 主进程启动约 16ms（约 60fps）定时器：`screen.getCursorScreenPoint()` 得到全局光标坐标，`setPosition(cursorX - offsetX, cursorY - offsetY)`；**完全不做屏幕工作区/显示器范围钳制**，负坐标、多显示器坐标原样生效
- 拖拽中不频繁写库；`drag-end` 时把最终 `x`、`y` 写入 `window_state`（upsert）；异常中断（失焦/退出）也确保停止定时器并落库
- 启动恢复：读取 `window_state` 按保存坐标 `setPosition`，不强制拉回屏幕内；无记录时默认主显示器工作区右下角
- **兜底**：托盘菜单「重置宠物位置」→ 移回主显示器工作区右下角并更新 `window_state`
- 透明区点击穿透由渲染层 `pointermove` 命中测试 + IPC `setIgnoreMouseEvents(true, {forward:true})` 实现；拖拽期间临时关闭穿透，结束后恢复

---

## 9. 采样与提醒规则

- 常量：`TICK_MS=5000`、`SAVE_INTERVAL_MS=60000`、`MAX_DELTA_MS=TICK_MS*3`；默认空闲阈值 60 秒、空闲重置 300 秒、提醒间隔 45 分钟、稍后提醒 5 分钟
- 每 5 秒 tick：`powerMonitor.getSystemIdleTime()` 小于空闲阈值且未锁屏未休眠 → 累加 `min(delta, 9000ms)` 到 `usage_daily` 与连续活跃
- 监听 `lock-screen`/`unlock-screen`/`suspend`/`resume`；恢复时重置时间戳避免休眠时长被计入
- 跨天：每次 tick 用当前本地日期算 `date_key`，变化则新的一天从 0 开始
- 连续活跃达提醒间隔：触发一次（系统 Notification 标题「喵时提醒」+ IPC 通知宠物窗举牌气泡，写 `reminder_log`），随后重置连续计时；「稍后提醒」推迟 `snooze_minutes`；空闲达 `idle_reset_seconds` 归零连续活跃
- 连续计时与提醒状态为运行期状态；应用启动时幂等迁移，退出前落盘并关闭数据库

---

## 10. 设计风格与窗口规划

### 风格

温暖明亮的手绘贴纸风：奶油米白画纸底色（`#FFF8EC`/`#FFFFFF`/`#F4E9D8`/`#2B2430`），主色 `#FF9A5C`/`#FFD166`/`#FF7A90`/`#6FC7B8`；2px 墨色粗描边、硬偏移投影、圆角、贴纸标签；字体 Nunito + PingFang SC（标题 28px/800，正文 14px/500）；悬停位移、按压缩放、焦点环、弹跳入场微动效。宠物窗完全透明，只显示小猫、柔光阴影、进度环与气泡。

### 宠物悬浮窗

- 透明无边框置顶 `skipTaskbar` `resizable:false`；SVG 橘白小猫（圆脸、大眼睛、腮红、摇摆尾巴）+ CSS 动画：待机呼吸/眨眼、开心爱心、困倦哈欠、提醒举牌
- 下方细圆环进度表示距下次休息剩余时间
- 悬停显示今日活跃/倒计时；单击台词气泡+开心爱心；双击开统计；右键菜单；自由拖拽

### 统计面板窗口

- 标题「喵时 · 今天也辛苦啦」+ 统计中/已暂停状态胶囊 + 设置按钮
- 四张卡片：今日活跃时长、本周累计、当前连续活跃、今日提醒次数
- 本周柱状图：周一至周日 7 根圆角柱，今日橘色高亮，其余暖黄/薄荷绿，悬浮显示具体时长
- 最近 7 天历史列表，空状态小猫插画与引导文案

### 设置窗口

- 分区卡片：休息提醒（提醒间隔滑杆、稍后提醒分钟）、活跃判定（空闲阈值、离开重置时长）、外观与行为（宠物大小、始终置顶、开机自启、提醒声音、暂停统计）
- 底部「恢复默认」「保存设置」+ 保存轻提示

### 提醒气泡与通知

- 系统通知标题「喵时提醒」；气泡奶白底、粗描边、轻微弹跳入场；气泡内「稍后提醒」「知道啦」按钮可点击

---

## 11. 跨电脑可移植打包保证

- 目标 Windows 10/11 x64；产出 `release/MiaoTime-win32-x64/`（`MiaoTime.exe` + Electron 运行时 + `resources/app` 内构建产物、精简 `package.json` 与 `sql.js` wasm）+ `release/MiaoTime-win32-x64.zip`
- 零原生模块（sql.js WASM）、零外部 CDN、零运行时下载；字体系统回退或本地内置；图标由 `scripts/gen-icons.mjs` 生成并随包
- 路径健壮性：不写死 `/home`、`/mnt/f`、盘符、用户名；资源用 `__dirname`/`process.resourcesPath` 相对定位；数据写 `app.getPath('userData')` 自动创建；兼容中文用户名、空格与中文路径
- `app.setAppUserModelId` 支持 Windows 通知；自启用 `app.setLoginItemSettings` 的 `process.execPath`；单实例锁
- 每次改动后 `npm run pack:win` 重新生成 zip；`.gitignore` 追加 `out/`、`release/`、`*.bak`
- README 写明：先完整解压整个文件夹再双击 `MiaoTime.exe`，不要直接在压缩包内运行；SmartScreen 提示选「更多信息 → 仍要运行」
- 异机模拟验收：zip 解压到带中文/空格的新目录 + 全新 `--user-data-dir` 启动冒烟；Windows 人工验证清单写入 `docs/test-plan.md`

---

## 12. 关键数据结构

```ts
export type PetState = 'idle' | 'happy' | 'sleepy' | 'reminding';

export interface UsageDay {
  dateKey: string;
  activeSeconds: number;
  reminderCount: number;
  updatedAt: string;
}

export interface Settings {
  reminderMinutes: number;
  snoozeMinutes: number;
  idleResetSeconds: number;
  launchAtLogin: boolean;
  alwaysOnTop: boolean;
  petScale: number;
  soundEnabled: boolean;
  paused: boolean;
}

export interface TrackerSnapshot {
  todayActiveSeconds: number;
  weekActiveSeconds: number;
  weekDays: Array<{ date: string; label: string; activeSeconds: number }>;
  continuousActiveSeconds: number;
  todayReminderCount: number;
  paused: boolean;
  nextReminderInSeconds: number;
  petState: PetState;
}
```

---

## 13. 计划目录结构

```text
/home/student/work/project/
├── package.json / electron.vite.config.ts
├── tsconfig.json / tsconfig.node.json / tsconfig.web.json
├── tailwind.config.ts / postcss.config.js
├── eslint.config.mjs / prettier.config.mjs / vitest.config.ts
├── .gitignore（追加 out/、release/、*.bak）
├── README.md / AGENTS.md
├── docs/（plan.md、status.md，实现后增 architecture.md、test-plan.md）
├── plans/roadmap.md
├── scripts/pack-win.mjs、scripts/gen-icons.mjs
├── resources/icon.png、tray.png
├── src/
│   ├── main/（index、windows、tray、ipc、services、db、auto-launch）
│   ├── preload/（index.ts、index.d.ts）
│   ├── shared/（types、constants、channels、schemas、stats、tracker-core、reminder-core、format、dialogues）
│   └── renderer/（index.html；src/main.tsx、App.tsx、styles/globals.css、lib/bridge.ts、views、components、hooks）
└── tests/（stats、tracker-core、reminder-core、schemas、format、db、tracker-service、ui、boundaries 等）
```

---

## 14. 里程碑（待执行）

1. **setup-foundation**：安装依赖，搭建 Electron + electron-vite + React + TS + Tailwind + shadcn 风格组件与 lint/format/test/verify 门禁
2. **shared-and-database**：shared 纯逻辑 + sql.js 数据库、迁移及 Repository
3. **main-services**：窗口、托盘与重置位置、IPC、单实例、5 秒采样、提醒通知、开机自启、自由拖拽落库
4. **pet-ui**：SVG 小猫动画与透明宠物窗（自由拖拽、穿透、点击台词气泡、悬停、双击、右键菜单）
5. **dashboard-settings-ui**：统计面板与设置页、视觉样式
6. **tests-and-visual**：单测/集成/组件测试 + playwright-cli 截图走查
7. **portable-pack**：win32 便携打包脚本产出 exe 与 zip，异机路径/全新数据目录冒烟 + Windows 验证清单
8. **docs-and-commit**：更新 README/AGENTS/架构/测试文档并提交 Git

---

## 15. 约束与已知限制

- 不修改旧项目 `/home/student/work/PokerPlayground`；不修改 git config（提交用 `git -c user.name=chabeilong -c user.email=chabeilong@users.noreply.github.com`）
- 仓库在 F 盘（9p），依赖安装与构建串行，避免并发 build；Electron 下载失败可设置 `ELECTRON_MIRROR` 重试
- WSLg 下启动 Electron 需 `--no-sandbox`（仅 UI 预览/冒烟，真实 Windows 桌面行为需用户在 Windows 实测）
- 实时统计状态在内存中，应用重启后连续活跃计时重置（历史日数据仍持久化）
- 不按应用统计软件使用时长（后续扩展）；不做云同步、皮肤商店、跨平台打包
