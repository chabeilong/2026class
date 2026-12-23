# 喵时（MiaoTime）

一只常驻 Windows 桌面的橘白小猫，陪你工作学习：自动统计整台电脑的今日与本周活跃使用时长，连续用眼过久时提醒你休息。界面采用温暖明亮的手绘贴纸风，完全离线运行，并以免安装绿色版 exe 交付。

## 功能一览

- **桌面悬浮小猫**：透明、无边框、置顶、跳过任务栏，支持托盘菜单与单实例保护
- **小猫互动**：
  - 单击：随机中文台词气泡 + 开心表情与爱心，带冷却防刷屏
  - 双击：打开统计面板（500ms 双击判定窗口）
  - 悬停：显示今日活跃与下次休息倒计时
  - 右键：菜单（统计 / 设置 / 暂停统计 / 隐藏宠物 / 退出）
  - 连续活跃偏久：小猫困倦、打哈欠
  - 休息提醒：举牌 + 气泡「喵，该休息一下啦」，含「稍后提醒」「知道啦」按钮，同时发送系统通知
- **自由拖拽**：按住小猫拖到鼠标所在的任意位置，**不做屏幕边界约束**（支持负坐标与多显示器）；松手保存实际坐标，下次启动按坐标恢复；托盘菜单「重置宠物位置」作为兜底
- **点击穿透**：透明区域穿透鼠标事件，小猫可见区域可点击、可拖拽
- **活跃时长统计**：基于 `powerMonitor.getSystemIdleTime()` 统计整机活跃时间，按本地日期累计今日时长，汇总本周周一至周日明细；锁屏与休眠期间不计时
- **统计面板**：今日活跃、本周累计、当前连续活跃、今日提醒次数、本周柱状图、最近 7 天记录；左上角「返回」回到上一级
- **设置**：提醒间隔、稍后提醒分钟、空闲重置阈值、宠物大小、始终置顶、开机自启、提醒声音、暂停统计；支持恢复默认与保存提示
- **本地持久化**：SQLite（sql.js WASM）单文件，无原生模块；重启数据不丢，损坏自动备份 `.bak` 并重建
- **跨电脑交付**：便携绿色版 `MiaoTime.exe` + 完整压缩包，目标 Windows 10/11 x64，无需 Node.js 或安装步骤

## 界面预览

| 宠物窗（待机）                             | 单击台词                                       | 悬停信息                                    |
| ------------------------------------------ | ---------------------------------------------- | ------------------------------------------- |
| ![小猫待机](docs/screenshots/pet-idle.png) | ![小猫台词](docs/screenshots/pet-dialogue.png) | ![小猫悬停](docs/screenshots/pet-hover.png) |

| 统计面板                                            | 设置窗口                                           |
| --------------------------------------------------- | -------------------------------------------------- |
| ![统计面板](docs/screenshots/dashboard-desktop.png) | ![设置窗口](docs/screenshots/settings-desktop.png) |

窄窗截图见 `docs/screenshots/dashboard-narrow.png`、`docs/screenshots/settings-narrow.png`。

## 交付物与运行方式

打包产物位于 `release/`（已在 `.gitignore` 中忽略，不随 Git 提交）：

- 免安装目录：`release/MiaoTime-win32-x64/MiaoTime.exe`
- 压缩包：`release/MiaoTime-win32-x64.zip`（包内根目录即 `MiaoTime.exe`）
- 校验文件：`release/MiaoTime-win32-x64.zip.sha256`
- 包内附 `使用说明.txt`

**Windows 运行方法**：把 `MiaoTime.exe` 所在文件夹（或压缩包解压后的文件夹）放在任意路径，双击 `MiaoTime.exe`。请先完整解压再运行，不要直接在压缩包预览里双击。若系统弹出 SmartScreen，点击「更多信息」→「仍要运行」。

数据保存在当前 Windows 用户的数据目录 `%APPDATA%\miao-time\miao-time.db`。

## 开发环境

- Node.js（已验证 v24）、npm
- 开发与打包脚本在 WSL / Linux 下可直接执行；真实桌面效果需在 Windows 上运行打包后的 exe 验证
- 无原生模块依赖，不需要 MySQL 或额外数据库服务

```bash
npm install                      # 安装依赖
npm run dev:renderer             # 浏览器预览渲染层 http://localhost:5174/#/pet
npm run build                    # 构建 main / preload / renderer 到 out/
npm run pack:win                 # 构建并产出 Windows 便携目录与 zip
npm run pack:win -- --skip-build # 复用已有 out/ 仅重新组装与压缩
```

浏览器预览路由：`#/pet`（宠物窗）、`#/dashboard`（统计面板）、`#/settings`（设置）；预览使用 mock 数据与降级桥接，真实托盘、通知、透明窗口与空闲检测需在 Electron/Windows 运行。

## 质量门禁

```bash
npm run lint          # ESLint 类型感知检查（含分层边界规则）
npm run format:check  # Prettier 校验
npm run typecheck     # tsc --noEmit（node + web 两套配置）
npm run test          # Vitest 单测 / 集成 / 组件测试
npm run verify        # 以上全部 + build，顺序执行
```

## 项目结构

```text
src/
├── main/                 # Electron 主进程
│   ├── index.ts          # 启动装配：数据库、窗口、托盘、IPC、采样循环
│   ├── windows.ts        # 宠物窗 / 统计窗 / 设置窗管理、就绪显示与加载重试
│   ├── tray.ts / tray-template.ts # 托盘与托盘菜单模板
│   ├── ipc.ts            # IPC 路由（Zod 校验入参）
│   ├── pet-drag.ts       # 自由拖拽控制器
│   ├── services/tracker-service.ts # 活跃采样、提醒调度、持久化服务
│   ├── db/               # sql.js 数据库客户端、迁移、表结构与 Repository
│   ├── auto-launch.ts    # Windows 开机自启
│   ├── timer-loop.ts     # 5 秒采样与每秒广播循环
│   └── logger.ts
├── preload/index.ts      # contextBridge 暴露 window.miao 白名单 API
├── renderer/             # React 19 + Vite 5 + Tailwind 3 渲染层
│   ├── index.html        # 含加载占位与资源加载失败提示
│   └── src/
│       ├── views/        # PetView / DashboardView / SettingsView
│       ├── components/   # 小猫 SVG、气泡、图表、设置控件、返回键、错误边界
│       ├── hooks/        # useTracker / useHistory / usePetDrag / usePetDialogue 等
│       └── lib/          # bridge、routing、sound、utils
└── shared/               # 纯函数、常量、类型、Zod Schema、IPC 频道
scripts/
├── gen-icons.mjs         # 纯 Node 生成 PNG / ICO 图标
├── pack-win.mjs          # Windows 便携版组装与 zip 打包
└── zip-writer.mjs        # 纯 Node ZIP 写入器（支持中文文件名）
resources/                # 生成的 tray.png / icon.png / icon.ico
tests/                    # Vitest 测试（纯逻辑、数据层、服务、UI、边界守卫）
docs/                     # 项目文档与视觉走查截图
```

## 技术栈

| 层次       | 选型                                                                                               |
| ---------- | -------------------------------------------------------------------------------------------------- |
| 桌面框架   | Electron 45.8.2（Main / Preload / Renderer，sandbox + contextIsolation）                           |
| 语言与构建 | TypeScript 5（strict、noUncheckedIndexedAccess、禁止 any）、electron-vite 5、Vite 5                |
| 渲染层     | React 19、Tailwind CSS 3.4.17、Radix Slider/Switch、lucide-react、recharts                         |
| 校验       | Zod                                                                                                |
| 数据库     | sql.js（SQLite WASM，无原生模块），Repository + 幂等迁移 + 原子落盘                                |
| 测试与规范 | Vitest、@testing-library/react、类型感知 ESLint 9、Prettier                                        |
| 打包       | 自研 `scripts/pack-win.mjs`（复用本地 Electron 版本对应的 win32-x64 预编译包）+ 纯 Node ZIP 写入器 |

## 文档索引

- [`docs/status.md`](docs/status.md)：项目现状快照（新会话先读）
- [`docs/handoff.md`](docs/handoff.md)：跨电脑同步步骤与今日收尾交接
- [`docs/plan.md`](docs/plan.md)：项目规划、里程碑与最终完成情况
- [`docs/architecture.md`](docs/architecture.md)：架构选型、程序分层、IPC、自由拖拽、采样提醒、打包设计
- [`docs/database.md`](docs/database.md)：数据库设计、表结构、迁移与持久化策略
- [`docs/test-plan.md`](docs/test-plan.md)：自动化测试分层、异机冒烟记录、Windows 人工验收清单
- [`AGENTS.md`](AGENTS.md)：协作与工程约定（给后续 AI/贡献者）

## 常见问题

- **退出后如何重新打开？** 没有开始菜单项和桌面快捷方式，重新双击 `MiaoTime.exe` 即可；数据仍在，历史与小猫位置都会恢复。也可以右键 `MiaoTime.exe` 创建快捷方式到桌面。
- **小猫拖到看不见的地方了？** 右键 Windows 托盘区的「喵时」图标 →「重置宠物位置」。
- **统计面板打开时短暂显示占位？** 这是内置加载占位；应用会等页面渲染完成后才显示窗口。若渲染报错，会显示错误提示与「重新加载」按钮，不再出现空白。
- **换电脑怎么用？** 复制 `release/MiaoTime-win32-x64.zip` 或整个 `MiaoTime-win32-x64` 文件夹到目标 Windows 10/11 x64 电脑，完整解压后双击 `MiaoTime.exe`；无需安装 Node.js，完全离线。
- **如何清空统计？** 退出喵时后删除 `%APPDATA%\miao-time\miao-time.db`，重新启动会生成空数据库。
- **开发机环境提示**：WSL 中通过工具启动的 Windows 子进程可能带进程级 `ELECTRON_RUN_AS_NODE=1`，会让 Electron 以 Node 模式运行；这只影响开发工具链启动，未写入用户/系统环境变量，正常双击不受影响。冒烟测试时可在 PowerShell 中先清除该变量。
