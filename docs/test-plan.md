# 喵时 · 测试计划与验证清单

> 最后更新：2026-12-24

## 1. 自动化测试分层

当前共 **18 个测试文件、103 条测试**，由 `npm run test` 执行：

| 层级           | 文件                                                                                                                                                                                 | 内容                                                                                                                                                                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 纯逻辑单测     | `stats.test.ts`、`tracker-core.test.ts`、`reminder-core.test.ts`、`schemas.test.ts`、`format.test.ts`、`dialogues.test.ts`、`drag.test.ts`、`pet-drag.test.ts`、`timer-loop.test.ts` | 日期键与周一至周日范围、活跃采样与锁屏/休眠/resume 钳制、跨天切日期、提醒状态机与稍后提醒、Zod 校验边界、时长格式化、台词冷却、自由拖拽坐标（无边界约束/负坐标）                                                                             |
| 数据层集成     | `db.persistence.test.ts`、`db.repository.test.ts`                                                                                                                                    | 真实 sql.js：迁移幂等、`usage_daily` 原子累加、`reminder_log`、`app_settings`、`window_state` 任意坐标保存恢复、损坏库 `.bak` 备份与重建                                                                                                     |
| 主进程服务集成 | `tracker-service.test.ts`、`boundaries.test.ts`、`tray-template.test.ts`                                                                                                             | 注入假 `powerMonitor` 与假时钟模拟 45 分钟提醒、空闲/锁屏/休眠不计时、跨午夜新日期；目录分层边界守卫；托盘菜单顺序/文案/动作（含重置位置）                                                                                                   |
| 组件与界面     | `ui.pet.test.tsx`、`ui.dashboard.test.tsx`、`ui.settings.test.tsx`、`preview-bridge.test.ts`                                                                                         | 小猫悬停信息、单击台词、双击打开统计、**300ms 间隔双击回归**、自由拖拽、提醒气泡按钮；统计四卡/图表历史/暂停空状态/返回；设置滑杆开关/保存/恢复默认/返回；预览导航栈（设置→统计→小猫）                                                       |
| 浏览器视觉走查 | `docs/screenshots/`                                                                                                                                                                  | playwright-cli 驱动 Chromium 打开三视图，覆盖 1280×900 桌面、640×1000 窄窗、340×400 宠物窗，截取待机/点击台词/悬停/统计/设置并检查控制台无错误                                                                                               |
| 端到端自动化   | `e2e/app.e2e.mjs`（`npm run test:e2e`）                                                                                                                                              | playwright-core 驱动 Electron 真实启动（隔离 `--user-data-dir`）：小猫悬浮窗出现 → 单击小猫出现台词气泡 → 双击打开统计面板并检查四卡 → 打开设置切换提醒声音并保存 → 返回后统计仍在 → 再返回后小猫仍在 → 关闭应用后校验 sqlite 表结构与保存值 |

门禁：`npm run verify` 依次执行 `lint` → `format:check` → `typecheck` → `test` → `build`，2026-12-24 全部通过。
`npm run test:e2e` 独立执行（先 `npm run build`），不并入 `verify`，避免无图形环境失败；`npm run verify:full` 将两者串起来（verify + E2E），用于发版/交付前的完整验证。2026-12-24 在本机 WSLg + Linux Electron 通过（需先准备 Electron 运行时及系统库）。E2E 流程对应 `docs/classmate-trial.md` 的主要人工步骤，减少手工遗漏。

## 2. 便携打包流程

```bash
npm run pack:win                    # 构建 + 生成图标 + 复用/下载 Electron win32-x64 + 组装 + 写入 exe 图标 + 压缩
npm run pack:win -- --skip-build    # 复用已有 out/ 重新组装与压缩
node scripts/gen-icons.mjs          # 仅重新生成图标资源
```

产物：

- 免安装目录：`release/MiaoTime-win32-x64/`（`MiaoTime.exe` + Electron 运行时 + `resources/app` + `使用说明.txt`）
- 压缩包：`release/MiaoTime-win32-x64.zip`（压缩包根目录即 `MiaoTime.exe`）
- 校验文件：`release/MiaoTime-win32-x64.zip.sha256`

打包脚本要点：

- 目标平台 `win32-x64`，Electron 版本跟随 `node_modules/electron`（当前 45.8.2），下载缓存位于 `release/.cache/`
- 运行时依赖仅保留 `sql.js`（`package.json` + `dist/sql-wasm.js` + `dist/sql-wasm.wasm`）与 `zod`；无原生模块、无外部 CDN、无运行时下载
- `resedit` 仅作为 devDependency 在打包时把 `resources/icon.ico` 写入 `MiaoTime.exe` 图标资源，不进入运行时
- 资源用 `__dirname`/`app.getAppPath()`/`process.resourcesPath` 相对定位；数据写 `app.getPath('userData')`；不写死路径/盘符/用户名
- 图标由 `scripts/gen-icons.mjs` 纯 Node 生成：`resources/tray.png`、`icon.png`、`icon.ico`
- 已存在便携目录时复用 Electron 运行时、仅替换 `resources/app`（避免大批量删除已存在文件）
- 测试参数：`--user-data-dir=<路径>` 指定数据目录；`--smoke-test` 启动完成后 2 秒自动退出

## 3. 异机模拟冒烟记录

### 2026-12-24（写入 exe 图标后的新包）

| 检查项                                      | 结果                                                                                                    |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| 新 zip 完整性（Python `zipfile.testzip()`） | 通过；681 个文件，168.6 MiB；SHA256 `423a6a4037fba20546e8a463489b91ebf87c4f1b0ac259d73e2ee4c47e764bd1`  |
| exe 图标资源                                | resedit 检查 `MiaoTime.exe` 存在图标资源组（id 1 / lang 1033 / 4 个图标，与 `resources/icon.ico` 一致） |
| Windows 自带解压                            | PowerShell `Expand-Archive` 解压到 `教师电脑 测试\喵时 便携版` 成功                                     |
| 新 exe 启动冒烟                             | 在中文/空格目录运行 `MiaoTime.exe --smoke-test`，启动后生成 `miao-time.db` 并自动退出                   |
| 自动化 E2E（WSLg + Linux Electron）         | `npm run test:e2e` 通过：隔离数据目录、单击台词、双击统计、设置保存、两层返回、数据库表与设置值校验     |

### 2026-12-23（首次打包，功能与交互完整冒烟）

| 检查项                                        | 结果                                                                                                                                                                                                            |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 最新 zip 完整性（Python `zipfile.testzip()`） | 通过；681 个文件，168.7 MiB；SHA256 `6208130b8c6334a37fccca715c29aa7a23d3a59dfcff6a86af544fe4088e8fb3`                                                                                                          |
| zip 结构                                      | 含 `MiaoTime.exe`、`使用说明.txt`、`resources/app/package.json`、`out/main/index.js`、`out/preload/index.js`、`out/renderer/index.html`、`sql-wasm.wasm`、`zod`、`resources/tray.png`；无 `default_app.asar`    |
| Windows 自带解压                              | PowerShell `Expand-Archive` 解压到含中文与空格目录成功，`MiaoTime.exe` 与 `使用说明.txt` 均生成                                                                                                                 |
| 中文与空格路径启动                            | 解压到 `教师电脑 测试\喵时 便携版` 后用全新 `用户 数据\崭新配置` 启动成功，日志输出「喵时已启动」并进入烟测自动退出（exit 0）                                                                                   |
| 全新数据目录                                  | 不存在的 `--user-data-dir` 自动创建目录与 `miao-time.db`                                                                                                                                                        |
| 数据库结构与默认值                            | `app_settings`、`reminder_log`、`schema_migrations`、`usage_daily`、`window_state` 均存在；默认设置 `45/5/300/...` 与初始窗口位置正确                                                                           |
| 真实双击与统计面板渲染                        | 通过 CDP 在 Windows 实际进程中模拟真实鼠标双击小猫（间隔 220ms），统计面板目标创建并渲染出「今日活跃时长 / 本周累计 / 继续活跃 / 提醒次数」、周柱状图与历史；在英文路径、中文空格路径、真实用户数据目录下均通过 |
| 空白兜底                                      | 打包版 `index.html` 包含加载占位与错误提示；React 挂载后占位被替换；统计/设置窗口在 `ready-to-show` 后显示；`AppErrorBoundary` 捕获渲染异常                                                                     |

> 开发机说明：当前开发环境通过工具启动的部分 Windows 子进程带进程级 `ELECTRON_RUN_AS_NODE=1`（仅进程级、未写入用户/系统环境变量），会让 Electron 以 Node 模式运行；冒烟时已在 PowerShell 中清除该变量。教师电脑正常双击运行时不存在该变量，不受影响。

## 4. Windows 人工验证清单（提交前逐项勾选）

### 交付与启动

- [ ] 将 `release/MiaoTime-win32-x64.zip` 复制到 Windows 10/11 x64 电脑并**完整解压**后再运行，不要直接在压缩包内双击
- [ ] 双击 `MiaoTime.exe` 能启动；若出现 SmartScreen，点击「更多信息」→「仍要运行」
- [ ] 无需 Node.js / npm / 数据库；断网可正常启动运行；无外部请求
- [ ] 路径包含中文和空格（如 `教师电脑 测试\喵时 便携版`）时可正常运行
- [ ] 重复启动只保留一个实例（单实例锁）
- [ ] 资源管理器/快捷方式中的 `MiaoTime.exe` 文件图标显示为自定义小猫图标
- [ ] 同学解压试用按 [`classmate-trial.md`](classmate-trial.md) 完成并填写记录

### 小猫悬浮窗与交互

- [ ] 小猫透明无边框悬浮在桌面、始终置顶、任务栏不显示普通窗；托盘与窗口使用小猫图标
- [ ] 单击小猫：弹出随机中文台词气泡并切开心表情，数秒后消失，连点有冷却
- [ ] 双击小猫（正常速度约 200–400ms）：稳定打开统计面板；500ms 内双击不会误触发单击台词
- [ ] 悬停显示今日活跃与下次提醒倒计时；右键弹出菜单
- [ ] 按住小猫可自由拖到任意位置（无边界约束，支持拖出屏幕边缘/多显示器负坐标），松手停留并保存；重启按原坐标恢复；托盘「重置宠物位置」可回到主屏右下角
- [ ] 透明区域点击穿透（可点到下方窗口），小猫可见区域可点击可拖拽

### 统计、设置与持久化

- [ ] 今日活跃与本周（周一至周日）统计随使用递增；空闲超过阈值后暂停累计
- [ ] 锁屏与休眠期间不计时，解锁/唤醒后继续且不补计离开时间
- [ ] 跨天自动切新日期；重启后历史、设置、小猫位置保留
- [ ] 统计面板显示四卡、周柱状图、最近 7 天记录；左上角「返回」关闭统计面板；设置按钮打开设置
- [ ] 设置窗口左上角「返回」：从统计面板进入时关闭设置回到统计；设置保存后显示成功提示，重启保留，恢复默认可用
- [ ] 数据库损坏时自动备份 `.bak` 并重建，应用仍可启动

### 提醒与托盘

- [ ] 连续活跃达到提醒间隔后弹出系统通知「喵时提醒」+ 小猫举牌气泡；点击「稍后提醒」按设置时长再提醒；「知道啦」重置连续计时并记录今日提醒次数
- [ ] 离开电脑达到「离开后重置连续活跃」时长后连续活跃归零
- [ ] 开机自启、始终置顶、提醒声音、暂停统计按设置生效
- [ ] 托盘菜单：打开统计/设置、暂停恢复统计、显示隐藏宠物、重置宠物位置、退出均可用

## 5. 每次改动后的回归步骤

1. `npm run verify:full` 全部通过（依次执行 `verify` 与 `test:e2e`；单独调试时可分开运行）
2. 单独运行 `npm run test:e2e`（E2E 会先执行 build）确认窗口主流程通过
3. `npm run pack:win` 重新生成 `release/MiaoTime-win32-x64/` 与 zip
4. 按第 3 节在含中文与空格的新目录 + 全新 `--user-data-dir` 重新冒烟
5. 记录新的 zip SHA256，并在 Windows 上过一遍第 4 节人工清单
