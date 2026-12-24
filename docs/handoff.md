# 跨电脑同步与收尾交接

> 最后更新：2026-12-25  
> 用途：换到另一台电脑继续做项目时，快速同步进度与恢复上下文。文档随 Git 提交同步；`node_modules/`、`out/`、`release/` 不提交，需要在新电脑重新安装/构建。

## 1. 另一台电脑如何同步本项目

仓库地址：`https://github.com/chabeilong/2026class.git`  
本项目的分支：本地 `project` 跟踪远程 `project`（不要覆盖远程 `main` / `master` / `poker-playground`）。

在另一台电脑（WSL / Linux / macOS 均可，Windows 上也可直接在项目目录打开）：

### 情况 A：全新克隆

```bash
git clone https://github.com/chabeilong/2026class.git
cd 2026class
git checkout -b project origin/project
```

或者直接克隆项目分支：

```bash
git clone -b project https://github.com/chabeilong/2026class.git miao-time
cd miao-time
```

### 情况 B：之前已经克隆过

```bash
cd <项目目录>
git fetch origin project
git checkout project
git reset --hard origin/project   # 确认本地没有未提交改动后再执行
```

### 克隆后恢复开发环境

```bash
npm install
npm run verify          # lint / format:check / typecheck / Vitest 全量测试 / build
npm run test:e2e        # Electron 端到端测试（需 Electron 运行时与图形桌面）
npm run verify:full     # 发版/交付前完整验证（verify + E2E）
npm run dev:renderer    # 浏览器预览 http://localhost:5174/#/pet
npm run pack:win        # 重新生成 Windows 便携 exe 与 zip（release/ 不随 Git 同步）
```

> 说明：`npm run test:e2e` 会先 build 再启动 Electron；Linux/WSL 下需要 WSLg/Xvfb 等图形桌面及 Electron 系统库（`libnspr4`/`libnss3`/`libasound2` 等），Windows 桌面上直接运行无需额外处理。  
> 如果只是需要运行成品：把原来的 `release/MiaoTime-win32-x64.zip` 或整个 `release/MiaoTime-win32-x64/` 文件夹用网盘/U 盘复制过去即可；在另一台电脑重新构建则需联网下载 Electron win32-x64 预编译包（脚本自动缓存到 `release/.cache/`）。

## 2. 新电脑阅读文档顺序

1. `docs/status.md`：当前现状、验证结果、交付产物、已知限制
2. `docs/session-2026-12-25.md`：最近一次会话逐轮记录（规范 Review 修正、Git 历史清理、重新打包与桌面同步、E2E 说明、遗留事项）
3. `docs/session-2026-12-24.md`：前一次会话逐轮记录（返回键、双击/空白修复、便携打包、倒计时按真实时间延续等）
4. `docs/assignment-checklist.md`：四张要求图核对、核心/延伸功能分类、交付四样与考试七题索引
5. `docs/handoff.md`（本文件）：本次会话记录与同步步骤
6. `docs/plan.md`：规划与完成情况、关键变更记录
7. `docs/architecture.md`：架构选型、程序分层、IPC、自由拖拽、采样提醒、打包架构
8. `docs/database.md`：数据库表结构、迁移、持久化与损坏恢复
9. `docs/test-plan.md`：测试分层、异机冒烟记录、Windows 人工验收清单
10. `docs/classmate-trial.md`：同学解压试用说明与记录模板
11. `README.md` / `AGENTS.md`：运行说明、协作约定与硬性边界
12. `miao-time.sql` / `考试.md`：数据库 SQL 导出与大作业七题回答

## 3. 2026-12-23 完成与排障记录

- 完成全部 8 个任务：脚手架与门禁、shared 逻辑与 sql.js 数据库、主进程服务、小猫 UI、统计/设置界面、测试与视觉走查、win32 便携打包、文档与 Git 提交
- 2026-12-23 代码提交：`4615eed`（`12.23任务清单除更新docs全部完成`）与 `b04d280`（`12.23包括更新docs已全部完成`）；2026-12-24 历史重写后提交哈希已更新，完整哈希以 `git log` 为准
- 今日修复与补充：
  1. **返回键**：统计面板 / 设置页左上角「返回」；设置返回上一级统计面板（浏览器预览用导航栈，Electron 关闭设置窗回到仍打开的统计窗）
  2. **双击小猫失效修复**：原单击延迟 240ms 小于真实双击间隔，导致二次点击被当新单击；改为双击窗口 `500ms`、单击延迟 `520ms`，并加 300ms 间隔回归测试
  3. **统计面板空白兜底**：`index.html` 内置加载占位与加载失败提示；新增 `AppErrorBoundary`；统计/设置窗口仅在 `ready-to-show` 后显示；加载中重复触发不再提前 `show()`；`did-fail-load` 自动重试一次并记录日志
  4. **打包脚本增强**：复用已组装的 Electron 运行时，仅更新 `resources/app`；支持 `--user-data-dir=` 与 `--smoke-test` 参数；纯 Node ZIP 写入器支持中文文件名
- 当时验证：`npm run verify` 通过；18 个测试文件、103 条测试；浏览器视觉走查截图在 `docs/screenshots/`
- 当时打包产物（原开发机 `release/` 的历史记录，不随 Git 提交）：
  - `release/MiaoTime-win32-x64/MiaoTime.exe`
  - `release/MiaoTime-win32-x64.zip`（681 个文件，168.7 MiB）
  - SHA256：`6208130b8c6334a37fccca715c29aa7a23d3a59dfcff6a86af544fe4088e8fb3`

## 3.1 2026-12-24 会话记录（家里电脑）

### 完成与新增

1. **自动化 E2E**：`e2e/app.e2e.mjs`（playwright-core 驱动真实 Electron 窗口），`npm run test:e2e`；新增 `npm run verify:full`（`verify` + `test:e2e`）。流程：隔离 `--user-data-dir` 启动 → 小猫悬浮窗 → 单击出现台词气泡 → 双击打开统计四卡 → 点击设置后统计窗关闭、修改提醒声音并保存 → 设置页点击返回后重新打开统计窗 → 统计返回后小猫仍打开 → 关闭应用后 sqlite 校验（6 张表、保存值、迁移版本 [1,2]（当时尚未加入 v3）、默认开机自启 1）。2026-12-24 在本机 WSLg + Linux Electron 通过。
2. **exe 文件图标**：安装 devDependency `resedit`，`scripts/pack-win.mjs` 增加 `applyExecutableIcon` 把 `resources/icon.ico` 写入 `MiaoTime.exe` 图标资源（id 1 / lang 1033 / 4 个图标）；重新打包并验证。
3. **数据库导出**：根目录 `miao-time.sql`（当时为 5 张表建表 + 索引 + 演示数据，现为 6 张表；SQLite 语法）；sql.js 空库执行验证通过（5 表、7 条 `usage_daily`、28 条 `reminder_log`、`reminder_count` 与 `shown` 一致、索引与 `schema_migrations` version 1 正常）。
4. **考试回答**：根目录 `考试.md`（按第五张图七题逐条回答，无额外学习心得）；`README.md` 补充 SQL 还原、无 `.env`/无演示账号、第一次试用入口。
5. **文档**：新增 `docs/classmate-trial.md`（同学解压试用说明与记录模板，实际记录待填写）、`docs/assignment-checklist.md`（四张要求图核对、核心/延伸功能分类、交付四样、规则边界与待办）；更新 `README.md`、`AGENTS.md`、`docs/status.md`、`docs/test-plan.md`、`docs/architecture.md`、`docs/plan.md`；清理工作区文档中的个人邮箱。
6. **桌面成品同步（家里电脑）**：最新便携版已覆盖到 `C:\Users\DELL\Desktop\喵时\`（681 个文件），桌面 `MiaoTime.exe` SHA256 与 `release/MiaoTime-win32-x64/MiaoTime.exe` 一致：`8d062bef7b863862690d73d7db74d834dd4b67a080ae4f7034a7654627584ea2`。当前用户关闭运行中的旧版后已完成覆盖。

### 最新打包产物（2026-12-24，写入 exe 图标后）

- `release/MiaoTime-win32-x64/`（免安装绿色目录）
- `release/MiaoTime-win32-x64.zip`（681 个文件，168.6 MiB）
- SHA256：`423a6a4037fba20546e8a463489b91ebf87c4f1b0ac259d73e2ee4c47e764bd1`
- 冒烟：Python `zipfile.testzip()` 通过；Windows `Expand-Archive` 解压到 `教师电脑 测试\喵时 便携版` 成功；新 exe 在中文/空格数据目录运行 `--smoke-test` 后生成 `miao-time.db`；resedit 校验 exe 图标资源存在。

### 本机环境与依赖（家里电脑）

- 仓库路径：`/home/chabeilong/work/project`（无系统 node/npm）
- 本次使用的 Node：`/home/chabeilong/.workbuddy/binaries/node/versions/24.14.0/bin`（临时工具路径，若换会话/换机器需确认是否仍可用）
- 安装依赖使用 npmmirror 源（npm 官方源很慢）；`node_modules/electron/dist/electron`（Electron 45.8.2 Linux 版）已下载
- Linux Electron 缺少 `libnspr4`、`libnss3`、`libasound2` 等系统库；本次在 `/tmp/miao-e2e-libs/root/usr/lib/x86_64-linux-gnu` 临时解压 `.deb` 补齐，运行 E2E 需带：
  `LD_LIBRARY_PATH=/tmp/miao-e2e-libs/root/usr/lib/x86_64-linux-gnu:/tmp/miao-e2e-libs/root/usr/lib/x86_64-linux-gnu/nss`
  并使用 `DISPLAY=:0`（WSLg）；脚本在 Linux 自动加 `--no-sandbox`。`/tmp` 重启后可能清空，需要时重新准备。
- 依赖变更：devDependencies 新增 `playwright-core@^1.66.1`（E2E）与 `resedit@^3.1.1`（写入 exe 图标）；打包运行时仍只依赖 `sql.js` 与 `zod`。
- 开发注意：工具启动的 Windows 子进程可能带进程级 `ELECTRON_RUN_AS_NODE=1`，冒烟时在 PowerShell 中清除；正常双击不受影响。

### 2026-12-24 改动已提交与 Git 历史邮箱清理

> 本节前几条是 2026-12-24 当时的记录；2026-12-25 核对发现邮箱清理状态已因后续合并而变化，现状见本节「2026-12-25 核对结果」。

- 2026-12-24 补充改动（E2E、exe 图标、SQL 导出、考试回答与文档）已提交：`73118f0`（`12.23晚完善项目内容`）；工作区干净（仅 `.codebuddy/` 本地工具数据为未跟踪忽略状态）。
- **历史邮箱已清理**：项目分支全部历史提交（含根提交 `c008088`）的作者与提交者邮箱已由个人邮箱统一替换为 `chabeilong@users.noreply.github.com`，提交者姓名保持 `chabeilong`，提交信息、作者/提交时间与代码内容不变；同时把曾误入仓库的 `.codebuddy/plans/*.md`（含旧个人邮箱文本）从全部历史提交中移除，Git 对象库中已无任何含个人邮箱的提交对象。
- 重写后的 `main` 提交序列：`c008088` → `358bc32` → `be113e7` → `4615eed` → `b04d280` → `73118f0`（随后本次 docs 更新另有一条 docs 提交，完整哈希以 `git log` 为准）。
- **本地 `.git` 清理**：已删除 `refs/original/*`、过期本地 reflog 并执行 `git gc --prune=now` 清理旧提交对象；同时移除了本地其它远程跟踪引用（`origin/main`、`origin/master`、`origin/poker-playground` 与旧 `origin/project`），确保交付 zip 的 `.git` 里不再残留含旧邮箱的历史对象；远程其它分支未做任何改动。`.codebuddy/` 本地目录文件仍保留在原工作区但已被忽略，交付打包时须排除。
- **2026-12-25 现状（以此为准）**：12-24 的两次合并曾把旧历史带回项目分支（19 个提交中 9 个为个人邮箱），2026-12-25 已在临时克隆中用 `git filter-branch`（`--env-filter` + `--index-filter`）再次重写并取回本地：本地 `project` 现为 **13 个提交**（HEAD `1494732`，保留合并结构），作者/提交者全部为 `chabeilong@users.noreply.github.com`；`.codebuddy/plans/*.md` 与误建的 `git push` 已从全部历史移除，历史文件内容中的个人邮箱替换为 noreply；`refs/original/*` 与旧的远程跟踪引用（`origin/main`、`origin/master`、`origin/poker-playground`、`origin/project`）已删除，`git reflog expire --expire=now --all` + `git gc --prune=now` 之后对象库扫描个人邮箱为 0。
- **远程 `origin/project` 仍是旧历史**：本机无 Git 凭据（未配置 credential helper），推送需 GitHub 用户名 `chabeilong` + Personal Access Token。交付前执行一次：

  ```bash
  cd <项目目录>
  git push --force origin project
  git fetch origin project   # 只同步 project 分支，避免把其它分支旧对象重新拉回本地 .git
  ```

  推送成功后远程 `project` 才与本地一致；之后日常提交用普通 `git push origin project`。推送完成后可用 `git log --all --format="%an <%ae>"` 确认只剩 noreply 邮箱。远程 `main`/`master`/`poker-playground` 为其它项目分支，未改动其历史；打包交给老师的 `.git` 前不要执行 `git fetch --all`。`.codebuddy/` 本地目录仍保留（已忽略，不再被跟踪，也不在任何历史中）。

- 提交给老师时压缩包保留 `.git`，但不要包含 `node_modules/`/`out/`/`release/`/`.codebuddy/`（已在 `.gitignore`，且 `.codebuddy/` 仅为本地工具数据）。

### 2026-12-24 晚间三项问题修复（当前未提交）

用户反馈：

1. 手动打开才计时、开机自启未生效、退出重开后计时重置
2. 本周活跃趋势只有今天，昨天记录丢失
3. 统计面板打开设置时两个窗口同时存在，要求设置替换统计、设置返回再显示统计

已完成：

- **开机自启**：`DEFAULT_SETTINGS.launchAtLogin = true`；迁移 v2 将旧库 `launch_at_login` 统一更新为 1（仅一次性迁移，用户之后可在设置关闭）；仅 Windows 打包版注册启动项（`win32 && app.isPackaged`），实际冒烟日志确认输出「已开启开机自启」且注册表 `HKCU\...\Run` 写入 `com.chabeilong.miaotime = "F:\...\MiaoTime.exe"`
- **计时继承（2026-12-24 晚按用户场景修正）**：用户要求“无论是否在软件里，倒计时都跟随真实时间流逝”：退出时剩余 43′27″，5 分钟后重开应为 38′27″。实现为 `runtime_state` 保存 `continuous_active_seconds + updated_at`，启动时 `连续活跃 = (saved + (now - updated_at)/1000) % (reminder_minutes * 60)`，关闭期间时间照常扣除、跨周期顺延；今日活跃始终从 `usage_daily` 继承；运行中的空闲/锁屏/暂停重置规则不变。`tests/tracker-restart.test.ts` 改为 3 条场景测试（含用户原话数值与跨周期）
- **周统计丢失原因**：检查本机数据发现 `%APPDATA%\miao-time\miao-time.db` 在 2026-12-24 被重新创建（迁移时间为 12-24），前一天数据因环境还原/重建丢失；已把打包版数据库默认改为 exe 同级 `data/miao-time.db`（`src/main/data-path.ts`），首次运行自动复制旧 AppData 数据库，目录不可写回退 userData；zip 排除 `data/`
- **窗口互斥切换**：`window-flow.ts` + `WindowManager`；从统计页打开设置先关闭统计窗口，仅保留设置窗口；设置页点击「返回」关闭设置并重新打开统计面板；普通关闭不重开、退出应用时 `markQuitting()` 阻止重开；从托盘直接打开设置返回后回到小猫
- **验证**：`npm run verify` 通过（21 个测试文件、117 条测试）；`e2e/app.e2e.mjs` 更新并通过（验证设置打开后统计关闭、设置返回重新打开统计）；`miao-time.sql` 更新为 6 张表/迁移 v2（当时；现为 v3）/默认 `launch_at_login=1`/runtime_state 演示行
- **最新打包**：`release/MiaoTime-win32-x64/` 与 zip（681 文件，168.6 MiB，SHA256 `bee29575ff3082af84c4c4e44073ab93dd4fce95760c61c416f9491e2efdc192`）；exe SHA256 `8d062bef7b863862690d73d7db74d834dd4b67a080ae4f7034a7654627584ea2`（含图标）；旧 AppData 数据库已迁移到 `release/MiaoTime-win32-x64/data/miao-time.db` 并保留统计
- **Git 状态**：上述代码/文档/SQL 改动尚未提交（等用户测试确认后再提交）；本地历史已于 2026-12-25 重写为 13 个 noreply 提交，首次推送需 `git push --force origin project`（远程仍为旧历史，见上文「2026-12-25 现状」）

## 4. 当前环境与重要约定

- 原开发机项目路径：`/home/student/work/project`（软链到 `/mnt/f/21QianYuanYuan/project`，Windows 路径 `F:\21QianYuanYuan\project`）
- 原开发机运行成品：`F:\21QianYuanYuan\project\release\MiaoTime-win32-x64\MiaoTime.exe`
- 家里电脑项目路径：`/home/chabeilong/work/project`；运行成品：`C:\Users\DELL\Desktop\喵时\MiaoTime.exe`（`C:\Users\DELL\Desktop\喵时\` 共 681 个文件；2026-12-25 已把 `resources\app\out` 与 `package.json` 同步为当日最新包 `fd94d062…` 的内容，`data\miao-time.db` 保留，exe 未变 `8d062bef…`）
- 数据目录：打包版默认 `exe同级/data/miao-time.db`（便携持久化，避免环境还原 C 盘 AppData 造成历史丢失；不可写时回退 `%APPDATA%\miao-time\miao-time.db`，首次运行自动迁移旧 AppData 数据库；`--user-data-dir` 覆盖优先）。原开发机默认 exe 在 `F:\21QianYuanYuan\project\release\MiaoTime-win32-x64\`，数据在 `release\MiaoTime-win32-x64\data\miao-time.db`
- Git 提交身份不在 config 中修改；提交用单次 `git -c user.name=... -c user.email=... commit -m "..."`（不在仓库文档中记录个人邮箱）
- 推送远程：`cd <项目目录> && git push origin project`（HTTPS 推送需 GitHub 用户名 + Personal Access Token；不要推送到远程 `main`）；2026-12-25 历史重写后的**首次**推送需加 `--force`，之后按普通推送
- 不修改旧项目 `/home/student/work/PokerPlayground`；不修改 git config
- `release/`、`out/`、`node_modules/`、`.eslintcache`、`.codebuddy/` 等不提交 Git；`.codebuddy/` 仅为本地工具数据，不要删除该目录，也不要依赖它同步进度（进度以 `docs/` 为准）

## 5. 还需完成 / 人工确认的事项

- **Git 提交**：等用户通知后提交 2026-12-24 与 2026-12-25 的全部改动；提交前跑 `npm run verify:full`（需图形环境；否则分别跑 `npm run verify` 与 `npm run test:e2e`）；提交后先 `git push --force origin project` 推送重写后的历史。
- **推送重写后的历史**：本地 `project` 已是 13 个 noreply 提交（`1494732`），远程 `origin/project` 仍为旧历史，需执行 `git push --force origin project`（需 GitHub 用户名 + PAT）并 `git fetch origin project` 核对。
- **最终 Review**：2026-12-25 已完成一轮对照 `AGENTS.md` 的规范 Review 与修正（详见 `docs/session-2026-12-25.md`）；交付前可按需再做一次终检。
- **同学解压试用**：按 `docs/classmate-trial.md` 把最新 zip 发给同学试用并填写记录（尚未记录）。
- **Windows 真机人工清单**：按 `docs/test-plan.md` 第 4 节确认锁屏/休眠不补计、系统通知、开机自启、提醒声音、多显示器负坐标自由拖拽、exe 图标等；对 2026-12-25 新包（zip SHA256 `fd94d0628143106a06c54e668f9e10d31c7f6ac0c44289dd6ee6bb79ca21a160`）补做异机冒烟（中文/空格目录 + 全新 `--user-data-dir`）与 `--smoke-test`；并在 Windows 真机跑一次 `npm run test:e2e` 或 `npm run verify:full` 留记录（目前仅 WSLg + Linux Electron 通过）。
- **可选扩展（明确暂不做）**：按应用统计使用时长（migration version 4）、统计历史详情/每日目标/成就、安装器/桌面快捷方式——用户因时间原因决定本轮不做。
