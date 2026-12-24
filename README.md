<<<<<<< HEAD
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

## 数据库导出（SQL 文件）

项目使用 SQLite（sql.js WASM）单文件数据库。项目根目录的 [`miao-time.sql`](miao-time.sql) 是数据库导出文件，包含全部建表语句（5 张表与索引）和一份虚构的演示数据，可以在空的 SQLite 数据库中直接还原：

- **DB Browser for SQLite**：新建数据库 → 工具 → 执行 SQL → 选择 `miao-time.sql` → 执行，即可看到表结构与演示数据。
- **命令行（sqlite3）**：`sqlite3 demo.db < miao-time.sql`。
- 也可以在项目里通过 `node_modules/sql.js` 执行该文件（与应用运行时使用同一个 SQLite 引擎）。

说明：本项目是纯本地桌面应用，**没有服务端和 `.env` 环境配置**；提醒间隔、空闲阈值等配置保存在数据库 `app_settings` 表中，可在应用内设置页修改。程序不需要登录，没有演示账号与密码。

**第一次试用**：双击 `MiaoTime.exe`（或开发时运行 `npm run dev:renderer` 在浏览器预览界面）→ 单击小猫看台词 → 双击小猫打开统计面板 → 点右上角设置修改提醒间隔/宠物大小 → 右键 Windows 托盘图标查看托盘菜单。

## 开发环境

- Node.js（已验证 v24）、npm
- 开发与打包脚本在 WSL / Linux 下可直接执行；真实桌面效果需在 Windows 上运行打包后的 exe 验证
- 无原生模块依赖，不需要 MySQL 或额外数据库服务
- 运行 `npm run test:e2e` 需要本机 Electron 运行时（`npm install` 自动下载）和图形桌面；WSL/无桌面 Linux 需准备 WSLg/Xvfb 与 Electron 所需系统库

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
npm run test:e2e      # Electron 端到端测试（真实窗口流程，需本机 Electron 运行时与图形桌面）
npm run verify        # 以上全部 + build，顺序执行
npm run verify:full   # verify + test:e2e（发版/交付前完整验证）
```

`verify` 不包含 E2E（无图形桌面/CI 环境无法启动 Electron）；`verify:full` 会先跑 `verify` 再跑 `test:e2e`，发版或交付前执行它。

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
e2e/                      # Electron 端到端测试（playwright-core 驱动真实窗口）
docs/                     # 项目文档、试用记录与视觉走查截图
```

## 技术栈

| 层次       | 选型                                                                                                            |
| ---------- | --------------------------------------------------------------------------------------------------------------- |
| 桌面框架   | Electron 45.8.2（Main / Preload / Renderer，sandbox + contextIsolation）                                        |
| 语言与构建 | TypeScript 5（strict、noUncheckedIndexedAccess、禁止 any）、electron-vite 5、Vite 5                             |
| 渲染层     | React 19、Tailwind CSS 3.4.17、Radix Slider/Switch、lucide-react、recharts                                      |
| 校验       | Zod                                                                                                             |
| 数据库     | sql.js（SQLite WASM，无原生模块），Repository + 幂等迁移 + 原子落盘                                             |
| 测试与规范 | Vitest、@testing-library/react、playwright-core（Electron E2E）、类型感知 ESLint 9、Prettier                    |
| 打包       | 自研 `scripts/pack-win.mjs`（复用本地 Electron win32-x64 预编译包）+ resedit 写入 exe 图标 + 纯 Node ZIP 写入器 |

## 文档索引

- [`docs/status.md`](docs/status.md)：项目现状快照（新会话先读）
- [`docs/assignment-checklist.md`](docs/assignment-checklist.md)：四张要求图核对、核心/延伸功能分类、交付四样与待办
- [`docs/handoff.md`](docs/handoff.md)：跨电脑同步步骤与会话交接记录
- [`docs/plan.md`](docs/plan.md)：项目规划、里程碑与最终完成情况
- [`docs/architecture.md`](docs/architecture.md)：架构选型、程序分层、IPC、自由拖拽、采样提醒、打包设计
- [`docs/database.md`](docs/database.md)：数据库设计、表结构、迁移与持久化策略
- [`docs/test-plan.md`](docs/test-plan.md)：自动化测试分层、异机冒烟记录、Windows 人工验收清单
- [`AGENTS.md`](AGENTS.md)：协作与工程约定（给后续 AI/贡献者）
- [`docs/classmate-trial.md`](docs/classmate-trial.md)：同学解压试用说明与记录模板
- [`miao-time.sql`](miao-time.sql)：数据库建表语句与演示数据（SQLite SQL）
- [`考试.md`](考试.md)：大作业考试第 1–7 题回答

## 常见问题

- **退出后如何重新打开？** 没有开始菜单项和桌面快捷方式，重新双击 `MiaoTime.exe` 即可；数据仍在，历史与小猫位置都会恢复。也可以右键 `MiaoTime.exe` 创建快捷方式到桌面。
- **小猫拖到看不见的地方了？** 右键 Windows 托盘区的「喵时」图标 →「重置宠物位置」。
- **统计面板打开时短暂显示占位？** 这是内置加载占位；应用会等页面渲染完成后才显示窗口。若渲染报错，会显示错误提示与「重新加载」按钮，不再出现空白。
- **换电脑怎么用？** 复制 `release/MiaoTime-win32-x64.zip` 或整个 `MiaoTime-win32-x64` 文件夹到目标 Windows 10/11 x64 电脑，完整解压后双击 `MiaoTime.exe`；无需安装 Node.js，完全离线。
- **如何清空统计？** 退出喵时后删除 `%APPDATA%\miao-time\miao-time.db`，重新启动会生成空数据库。
- **开发机环境提示**：WSL 中通过工具启动的 Windows 子进程可能带进程级 `ELECTRON_RUN_AS_NODE=1`，会让 Electron 以 Node 模式运行；这只影响开发工具链启动，未写入用户/系统环境变量，正常双击不受影响。冒烟测试时可在 PowerShell 中先清除该变量。
- **IDE 里 `.eslintcache` 只有一行、颜色也不同？** 它是 `eslint . --cache` 自动生成的单行 JSON 缓存，已由 `.gitignore` 忽略、不会提交；显示颜色只是编辑器图标主题/文件关联差异，可安全删除，下次运行 lint 会重新生成。
=======
# 班级通讯录（Next.js 16 + MySQL）

局域网可直接访问的同学通讯录，数据全部读写本机 MySQL 的 `student.message` 表。
页面通过 nginx 反向代理发布在 **http://192.168.73.33/**。

| 账户 | 密码 | 权限 |
| --- | --- | --- |
| 管理员（`.env.local` 的 `ADMIN_USERNAME`） | 见同一文件的 `ADMIN_PASSWORD` | 增 · 删 · 改 · 查（全部记录） |
| 普通用户（`.env.local` 的 `GUEST_USERNAME`） | 见同一文件的 `GUEST_PASSWORD` | 查看通讯录 + 提交自己的信息（不能改/删） |

> 仓库不保存任何真实口令，账号密码统一放在本机 `.env.local`（已被 `.gitignore` 忽略）。

---

## 一、下次换环境 / WSL 还原后，怎么重新打开

**只需要一条命令**：

```bash
bash /mnt/f/21QianYuanYuan/my-app1/restore.sh
```

它会自动完成：补装缺失的 nginx / mysql / node → 启动 F 盘上的 MySQL → 把 `deploy/nginx-addressbook.conf` 装回 `/etc/nginx` → 必要时 `npm install` / `npm run build` → 启动 Next.js → 自检并打印访问地址。

脚本幂等，服务已经在跑时再执行也安全（只会补齐缺的部分）。

> 前提：`/mnt/f/21QianYuanYuan/` 这两个文件夹要在原位（F 盘不会被 WSL 还原清掉）：
> - `db/` —— MySQL 数据目录 `mysqldata/`（真正的数据）、`start-mysql.sh`、`student.sql`
> - `my-app1/` —— 本网页的全部源码、依赖、构建产物、配置

### 给 AI 助手（或未来的自己）的说明

如果你拿到的只有这两个文件夹，按下面做即可：

1. 确认路径是 `/mnt/f/21QianYuanYuan/{db,my-app1}`（WSL 下 F 盘挂载为 `/mnt/f`）。
2. 执行 `bash /mnt/f/21QianYuanYuan/my-app1/restore.sh`，等它打印「恢复完成」。
3. 校验：`curl -s -o /dev/null -w '%{http_code}' http://192.168.73.33/` 应为 `200`；
   `mysql -h 127.0.0.1 -P 3306 -u mysqlAdmin -p -e "SELECT * FROM student.message;"` 应能出数据。
4. 登录账户见上表；配置在 `my-app1/.env.local`。

### 如果局域网（其他电脑）访问不到

WSL2 需要 Windows 侧把 80 端口转发进 WSL。用**管理员 PowerShell**执行一次：

```powershell
netsh interface portproxy add v4tov6 listenaddress=0.0.0.0 listenport=80 connectaddress=::1 connectport=80
netsh advfirewall firewall add rule name="WSL80" dir=in action=allow protocol=TCP localport=80
```

`C:\Users\<你>\.wslconfig` 里需要保留：

```ini
[wsl2]
[experimental]
hostAddressLoopback=true
```

---

## 二、日常操作

```bash
# 看状态
ss -lnt | grep -E ':(80|3000|3306) '

# 重启网站（改代码或改 .env.local 后）
kill "$(cat /tmp/addressbook.pid)" && bash /mnt/f/21QianYuanYuan/my-app1/start-web.sh

# 重新构建
cd /mnt/f/21QianYuanYuan/my-app1 && npm run build

# 日志
tail -f /tmp/addressbook.log     # Next.js
tail -f /tmp/web-mysql.log       # MySQL

# 数据库
mysql -h 127.0.0.1 -P 3306 -u mysqlAdmin -p student

# 备份数据库
mysqldump -h 127.0.0.1 -P 3306 -u mysqlAdmin -p --databases student \
  > /mnt/f/21QianYuanYuan/db/student.sql
```

> 脚本不保存任何密码：需要 `sudo` 的步骤（重载 nginx、补装依赖）运行时会提示输入；也可临时用 `SUDO_PASS=xxx bash restore.sh` 传入，不会落盘到仓库。

---

## 三、目录与文件说明

```
my-app1/
├── app/
│   ├── page.tsx                入口：按登录状态/角色分发视图
│   ├── login-view.tsx          未登录时的登录表单（直接渲染在 /）
│   ├── guest-view.tsx          普通用户：查看列表 + 提交自己的信息
│   ├── admin-view.tsx          管理员：搜索 + 新增 + 列表（含编辑/删除）
│   ├── contact-list.tsx        通讯录横向列表（管理员多一列「操作」）
│   ├── contact-form-fields.tsx 表单字段（姓名/性别/班级/联系方式/备注）
│   ├── name-input.tsx          姓名输入框：最多 4 字符，拼音输入不打断
│   ├── delete-button.tsx       删除按钮（二次确认）
│   ├── actions.ts              Server Action：登录/退出/保存/删除
│   ├── contacts/[id]/edit/     管理员编辑页
│   └── globals.css             Tailwind + P3 深蓝按钮样式（.btn / .btn-primary / .btn-ghost）
├── lib/
│   ├── db.ts                   mysql2 连接池
│   ├── auth.ts                 账户校验 + HMAC 会话 cookie（12h）
│   └── contacts.ts             message 表读写与统计
├── deploy/
│   └── nginx-addressbook.conf  nginx 站点配置（唯一可信副本）
├── .env.local                  账户密码、会话密钥、数据库连接（改动后需重启）
├── restore.sh                  一键恢复（本文第一节）
├── start-web.sh                只启动网站（假定依赖与 nginx 已就绪）
├── next.config.ts              Next.js 配置
└── node_modules/ .next/        F 盘上的依赖与构建产物（别删，删了 restore.sh 会重建）
```

---

## 四、数据表 `student.message`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | int unsigned, 自增 | 主键 |
| `name` | varchar(50) | 姓名（页面限制 ≤4 字符、必填） |
| `gender` | enum('男','女','未知') | 性别，默认「未知」 |
| `class_name` | varchar(50) | 班级（必填） |
| `contact` | varchar(30) | 联系方式（可留空） |
| `remark` | varchar(200) | 备注 |
| `created_by` | varchar(50) | 录入人账户（`Admin` / `guest`） |
| `created_at` / `updated_at` | timestamp | 自动维护 |

唯一键 `uk_name_class (name, class_name)`：同名同班会被拦住并给出提示。

---

## 五、常见问题

| 现象 | 处理 |
| --- | --- |
| 打开是 nginx 欢迎页 | 站点配置没装好：`bash restore.sh`，或检查 `/etc/nginx/sites-enabled/addressbook` |
| 502 Bad Gateway | Next.js 没起来：`tail -50 /tmp/addressbook.log`，然后 `bash start-web.sh` |
| 页面能开但列表空/报数据库错误 | MySQL 没起：`bash /mnt/f/21QianYuanYuan/db/start-mysql.sh` |
| 3306 被别的 MySQL 占用 | 系统自带 mysql 服务抢了端口：`sudo systemctl stop mysql`（start-mysql.sh 会自动停） |
| 改了密码不生效 | 改的是 `.env.local`，需要 `kill "$(cat /tmp/addressbook.pid)"` 后重跑 `start-web.sh` |
| 地址栏自动补全出 `/login` | 这是浏览器历史，不是站点行为（登录已合并到 `/`）。在建议项上按 `Shift+Delete` 删掉即可 |
| `student.sql` 和数据库不一致 | 重新导出（见第二节备份命令），它是恢复时的兜底 |
>>>>>>> 95b549ad2cbcdc1b2075ea02b2b5871eabf5a47a
