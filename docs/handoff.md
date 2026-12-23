# 跨电脑同步与今日收尾交接

> 日期：2026-12-23  
> 用途：换到另一台电脑继续做项目时，快速同步今日进度与恢复上下文。文档随 Git 提交同步；`node_modules/`、`out/`、`release/` 不提交，需要在新电脑重新安装/构建。

## 1. 另一台电脑如何同步本项目

仓库地址：`https://github.com/chabeilong/2026class.git`  
本项目的分支：本地 `main` 跟踪远程 `project`（不要覆盖远程 `main` / `master` / `poker-playground`）。

在另一台电脑（WSL / Linux / macOS 均可，Windows 上也可直接在项目目录打开）：

### 情况 A：全新克隆

```bash
git clone https://github.com/chabeilong/2026class.git
cd 2026class
git checkout -b main origin/project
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
git checkout main
git reset --hard origin/project   # 确认本地没有未提交改动后再执行
```

### 克隆后恢复开发环境

```bash
npm install
npm run verify          # 确认 lint / format / typecheck / 103 条测试 / build 全部通过
npm run dev:renderer    # 浏览器预览 http://localhost:5174/#/pet
npm run pack:win        # 重新生成 Windows 便携 exe 与 zip（release/ 不随 Git 同步）
```

> 如果只是需要运行成品：把原来的 `release/MiaoTime-win32-x64.zip` 或整个 `release/MiaoTime-win32-x64/` 文件夹用网盘/U 盘复制过去即可；在另一台电脑重新构建则需联网下载 Electron win32-x64 预编译包（脚本自动缓存到 `release/.cache/`）。

## 2. 新电脑阅读文档顺序

1. `docs/status.md`：当前现状、验证结果、交付产物、已知限制
2. `docs/handoff.md`（本文件）：今日收尾快照与同步步骤
3. `docs/plan.md`：规划与完成情况、关键变更记录
4. `docs/architecture.md`：架构选型、程序分层、IPC、自由拖拽、采样提醒、打包架构
5. `docs/database.md`：数据库表结构、迁移、持久化与损坏恢复
6. `docs/test-plan.md`：测试分层、异机冒烟记录、Windows 人工验收清单
7. `README.md` / `AGENTS.md`：运行说明、协作约定与硬性边界

## 3. 今日（2026-12-23）完成与排障记录

- 完成全部 8 个任务：脚手架与门禁、shared 逻辑与 sql.js 数据库、主进程服务、小猫 UI、统计/设置界面、测试与视觉走查、win32 便携打包、文档与 Git 提交
- 最新代码提交：`217d72d feat: 完成喵时桌面宠物应用、测试、文档与 win32 便携打包`（后续本文件与索引会再新增一个 docs 提交）
- 今日修复与补充：
  1. **返回键**：统计面板 / 设置页左上角「返回」；设置返回上一级统计面板（浏览器预览用导航栈，Electron 关闭设置窗回到仍打开的统计窗）
  2. **双击小猫失效修复**：原单击延迟 240ms 小于真实双击间隔，导致二次点击被当新单击；改为双击窗口 `500ms`、单击延迟 `520ms`，并加 300ms 间隔回归测试
  3. **统计面板空白兜底**：`index.html` 内置加载占位与加载失败提示；新增 `AppErrorBoundary`；统计/设置窗口仅在 `ready-to-show` 后显示；加载中重复触发不再提前 `show()`；`did-fail-load` 自动重试一次并记录日志
  4. **打包脚本增强**：复用已组装的 Electron 运行时，仅更新 `resources/app`；支持 `--user-data-dir=` 与 `--smoke-test` 参数；纯 Node ZIP 写入器支持中文文件名
- 最终验证：`npm run verify` 通过；18 个测试文件、103 条测试；浏览器视觉走查截图在 `docs/screenshots/`
- 最新打包产物（保存在原开发机 `release/`，不随 Git 提交）：
  - `release/MiaoTime-win32-x64/MiaoTime.exe`
  - `release/MiaoTime-win32-x64.zip`（681 个文件，168.7 MiB）
  - SHA256：`6208130b8c6334a37fccca715c29aa7a23d3a59dfcff6a86af544fe4088e8fb3`

## 4. 当前环境与重要约定

- 原开发机项目路径：`/home/student/work/project`（软链到 `/mnt/f/21QianYuanYuan/project`，Windows 路径 `F:\21QianYuanYuan\project`）
- 原开发机运行成品：`F:\21QianYuanYuan\project\release\MiaoTime-win32-x64\MiaoTime.exe`（无桌面快捷方式，退出后重新双击 exe 打开）
- 数据目录（与项目代码分离）：`%APPDATA%\miao-time\miao-time.db`
- Git 提交身份不在 config 中修改；提交用 `git -c user.name="chabeilong" -c user.email="chabeilong@users.noreply.github.com" commit -m "..."`
- 推送远程：`cd <项目目录> && git push`（远程分支 `project`，HTTPS 推送需 GitHub 用户名 + Personal Access Token）
- 不修改旧项目 `/home/student/work/PokerPlayground`；不修改 git config
- `release/`、`out/`、`node_modules/`、`.codebuddy/` 等不提交 Git；`.codebuddy/` 仅为本地工具数据，不要删除该目录，也不要依赖它同步进度（进度以 `docs/` 为准）

## 5. 还需人工确认的事项

按 `docs/test-plan.md` 第 4 节在真实 Windows 桌面确认：锁屏/休眠不补计、系统通知、开机自启、提醒声音、多显示器负坐标自由拖拽等系统级体验。代码与自动化验证层面已完成。
