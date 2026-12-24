# AGENTS.md

本文件面向后续参与本项目的 AI 助手与贡献者，说明项目位置、运行命令、架构边界与修改约定。

## 项目定位

- 应用名：**喵时（MiaoTime）**，Windows 桌面宠物（Electron），统计整机今日/本周活跃时长并提醒休息。
- 仓库：本机 `/home/chabeilong/work/project`；原开发机 `/home/student/work/project`（软链接指向 `/mnt/f/21QianYuanYuan/project`，WSL 原生路径/Windows F 盘同一目录）。两处为同一远程仓库的不同克隆。
- 远程：`origin = https://github.com/chabeilong/2026class.git`，本地分支 `project` 跟踪 `origin/project`；不要直接推送覆盖远程 `main`/`master`/`poker-playground`。
- 用户使用中文交流，文档与界面文案使用中文。
- 不修改旧项目 `/home/student/work/PokerPlayground`；不修改 git config（提交时用 `git -c user.name=... -c user.email=... commit`）。

## 快速命令

```bash
npm run dev:renderer   # 浏览器预览渲染层（端口 5174；#/pet #/dashboard #/settings）
npm run build          # electron-vite 三进程构建 → out/
npm run lint           # 类型感知 ESLint（含目录分层边界规则）
npm run format:check   # Prettier 校验
npm run typecheck      # tsc --noEmit：tsconfig.node.json + tsconfig.web.json
npm run test           # Vitest 全量测试
npm run test:e2e       # Electron 端到端测试（先 build；需要本机 Electron 运行时与图形桌面）
npm run verify         # lint + format:check + typecheck + test + build（提交前必须全过）
npm run verify:full    # verify + test:e2e（发版/交付前完整验证）
npm run pack:win       # 重新构建并产出 release/MiaoTime-win32-x64/ 与 zip
node scripts/gen-icons.mjs  # 重新生成 resources/ 图标
```

## 架构与分层硬规则

```text
renderer views/components/hooks → lib/bridge(window.miao) → preload → IPC → main services → shared 纯逻辑 → repository → sql.js
```

- `src/shared/**`：只允许纯函数、常量、类型、IPC 频道与 Zod Schema；禁止 import `electron`、`react`、`node:*`、`fs`、`path`。
- `src/renderer/**`：只负责展示与交互；禁止 import `electron`、`node:*`、`fs`、`path`、`src/main/**`；业务规则（计时、提醒判定、统计计算）不得写在组件里。
- `src/main/**` 与 `src/preload/**`：禁止 import `src/renderer/**`、`react`。
- 上述边界由 `eslint.config.mjs` 的 `no-restricted-imports` 和 `tests/boundaries.test.ts` 双重守卫，勿绕过。
- 文件不超过 300 行（跳过空行/注释）、函数复杂度不超过 20、禁止 `any`、类型导入使用 `import type`、导入顺序交给 `simple-import-sort`。
- IPC 入参必须用 Zod 校验（见 `src/shared/schemas.ts`），preload 仅暴露白名单 API（`window.miao`）。
- 窗口安全配置保持：`contextIsolation: true`、`nodeIntegration: false`、`sandbox: true`，不加载远程内容。

## 关键行为约定

- **自由拖拽**：按住小猫拖到鼠标所在任意位置，**主进程不做屏幕工作区/多显示器边界钳制**，负坐标允许；松开落库 `window_state(x, y)`；启动按保存坐标恢复；托盘「重置宠物位置」是唯一兜底。不要重新加回边界约束。
- **点击与双击**：`DOUBLE_CLICK_WINDOW_MS = 500`、`SINGLE_CLICK_DELAY_MS = 520`（常量定义在 `src/shared/constants.ts`；单击延迟必须大于双击窗口，确保真实用户双击不被单击计时器抢先重置）；修改交互阈值必须同步更新 `tests/ui.pet.test.tsx` 的回归测试。
- **返回键与窗口切换**：统计/设置页左上角「返回」；从统计面板打开设置时必须**先关闭统计窗口**，只保留设置窗口；在设置页点击「返回」关闭设置并重新打开统计窗口；从统计面板点「返回」回到桌面小猫。通过 `window-flow.ts` 的纯逻辑 + `WindowManager` 管理，区分「返回」关闭与普通关闭按钮（普通关闭不重开统计；退出应用时 `markQuitting()` 阻止重开）。浏览器预览按导航栈返回（设置→统计→小猫）。新增页面需同步接入。
- **加载兜底**：`src/renderer/index.html` 内含 `.boot-placeholder` 与管理加载失败提示的脚本；`AppErrorBoundary` 捕获渲染异常。不要移除占位，否则慢加载/异常会再次出现空白窗口。
- **统计窗口显示**：`WindowManager` 仅在 `ready-to-show` 后显示统计/设置窗口；加载中重复触发打开不得提前 `show()`；`did-fail-load` 自动重试一次并用 `logger.error` 记录。
- **采样与提醒**：
  - `TICK_MS = 5000`、`SAVE_INTERVAL_MS = 60000`、`MAX_DELTA_MS = 15000`（`TICK_MS * 3`）
  - 屏幕亮着（未锁屏/未休眠/未暂停）即计入活跃时长，不再使用 60s 空闲阈值；离开（空闲）重置连续活跃默认 300s（可调），提醒 45 分钟，稍后提醒 5 分钟；范围边界见 `src/shared/constants.ts`
  - 锁屏/休眠期间不计时；`resume` 重置时间戳且 delta 钳制，避免补计离开时长
  - 所有时间相关逻辑必须可注入时钟，单测不要依赖真实 `Date.now()`/真实计时器
- **配置持久化**：设置通过 `saveSettings`/`resetSettings` IPC 写入 SQLite；保存后主进程应用副作用（自启、置顶、托盘刷新）。

## 数据库约定

- 使用 sql.js（SQLite WASM，无原生模块）；打包版默认把数据库放在 **exe 同级 `data/miao-time.db`**（便携持久化，需保持可写，否则回退 `userData/miao-time.db`；首次运行会自动从旧 `userData/miao-time.db` 复制迁移）。`--user-data-dir=<绝对路径>` 覆盖优先（用于测试/便携隔离）。实现见 `src/main/data-path.ts`。
- 数据库迁移当前最高 version 3：version 2 新增 `runtime_state` 表保存连续活跃秒数与最近 flush 时间，重启时按 `updated_at` 到当前的真实流逝时间补扣倒计时（跨过提醒周期按周期取模顺延；今日活跃仍继承），并将 `launch_at_login` 默认值设为 1；version 3 为 `app_settings` 增加 `pet_appearance`。开机自启只在 `win32 && app.isPackaged` 调用 `setLoginItemSettings`。应用运行中的空闲/锁屏重置仍按原规则生效。
- 表结构只通过 `src/main/db/schema.ts` 中的幂等迁移修改，新增变更须提升 `MIGRATIONS` version 并补充迁移/损坏恢复测试；`CREATE ... IF NOT EXISTS` 天然幂等，`ALTER TABLE` 类迁移须提供 `isApplied` 钩子（结构已存在时只补记版本号）。
- 写入使用 `MiaoRepository` 内部事务与 `INSERT ... ON CONFLICT DO UPDATE` 原子累加；数据库文件通过“临时文件 + rename”原子落盘；损坏时备份 `.bak` 并重建。
- `window_state` 的 x/y 允许任意整数（含负数），不要加 CHECK 范围限制。
- 详细字段见 `docs/database.md`。

## 打包与交付约定

- `release/`、`out/`、`node_modules/`、`.eslintcache`、`.playwright-cli/`、`*.bak` 等已在 `.gitignore` 中忽略，不提交构建产物。
- `scripts/pack-win.mjs` 与 `node_modules/electron` 版本保持同步；Electron 包下载缓存在 `release/.cache/`，优先 npmmirror 镜像。
- 便携目录已存在时脚本复用 Electron 运行时、仅更新 `resources/app`，**不要对整个 `release/MiaoTime-win32-x64` 做 500+ 文件批量删除**（会触发环境安全删除保护）。
- 任何影响运行时的改动后都要执行 `npm run pack:win`，再按 `docs/test-plan.md` 的异机模拟步骤在含中文/空格目录 + 全新 `--user-data-dir` 做冒烟。
- 应用内资源路径必须用 `__dirname`/`app.getAppPath()`/`process.resourcesPath` 相对定位，禁止写死 `/home/...`、`/mnt/f/...`、盘符或用户名；运行时只依赖 `sql.js` 与 `zod`（其余渲染依赖已打进 bundle；不要引入原生 Node 模块）。
- 图标由 `scripts/gen-icons.mjs` 生成到 `resources/`；打包脚本使用 devDependency `resedit` 把 `resources/icon.ico` 写入 `MiaoTime.exe` 文件图标（不进入运行时）；启动参数 `--smoke-test` 会在启动 2 秒后自动退出，供冒烟脚本使用。

## 测试与视觉走查约定

- 测试文件放 `tests/*.test.ts(x)`；UI 组件测试使用 `// @vitest-environment jsdom` 与 `tests/helpers/` 中的 mock bridge / DOM mocks；新增逻辑优先补可注入时钟的纯函数。
- Electron 端到端测试在 `e2e/app.e2e.mjs`（playwright-core 驱动真实窗口），通过 `npm run test:e2e` 执行；发版/交付前跑 `npm run verify:full`（verify + E2E）一次完整验证，覆盖启动、单击台词、双击统计、形象切换、设置修改保存、统计/设置窗口互斥与返回层级、数据库校验。
- 浏览器视觉走查使用 `playwright-cli`（渲染层预览 `npm run dev:renderer`），结果截图放 `docs/screenshots/`；发现空白/布局问题先修复再交付。
- 修改后必须跑通 `npm run verify`；提交前确认 `git status` 只包含预期源码/文档/资源，不含 `out/`、`release/`、临时日志。

## 文档维护

- 新会话恢复顺序：`docs/status.md` → `docs/handoff.md` → `docs/plan.md` → `docs/architecture.md` / `docs/database.md` / `docs/test-plan.md`；需要逐轮细节时再读 `docs/session-2026-12-25.md`、`docs/session-2026-12-24.md` 与 `docs/assignment-checklist.md`（`docs/status.md` 顶部的顺序同样适用）。
- 每次功能、架构、数据库、打包或交互规则变化，同步更新对应文档与 `docs/status.md` 的状态/已知限制/下一步。
- 文档中如实区分“已验证”“需 Windows 人工验证”，不要夸大完成度。
