# 实时多人游戏平台（你画我猜）项目规划

> 记录日期：2026-12-17（Plan 模式讨论结论）
> 状态：**方案已确认，尚未开始编码**。文中所有技术细节为实现设计草案，编码时可按实际情况微调，但方向与约束不变。

---

## 1. 背景与需求

用户上一项目 `PokerPlayground`（Vite + React + Tailwind 前端，NestJS + TypeORM + MySQL 后端，三款本地扑克玩法、局域网 nginx 部署、严格 lint/format/typecheck/build 门禁与完整文档流）展现出以下优势与空白：

- **优势**：全栈 TypeScript、回合制规则/状态机与 AI 逻辑、模块化架构与边界测试、强工程化纪律。
- **空白**：无实时多人（WebSocket/房间/重连）、无用户/鉴权、无 CI、仓库 0 提交、视觉验收缺自动化。

新的项目目标：

- 练全栈 + 作品集：延续旧项目的工程化风格，做成一个完整可展示、可交付的作品。
- 规模：先交付一个**完整可玩版本**，架构上支持后续继续增加新玩法。
- 技术栈：尝试新栈，不重复旧项目的 Vite + NestJS + MySQL 组合。

---

## 2. 方向与选型结论

| 问题 | 结论 | 理由 |
|---|---|---|
| Web 还是桌面软件 / 单机游戏？ | **Web 网站** | 浏览器打开即可玩、跨平台易分享展示；桌面 `.exe`（Tauri/Electron）仍需连服务器，且 WSL 远程环境调试窗口不便；单机游戏会绕开服务端规则与持久化强项 |
| 实时怎么实现？ | **WebSocket（Socket.IO）** | HTTP 握手后升级为持久双向长连接；服务器持权威状态，校验玩家操作后广播给同房间玩家；断线重连用会话 token + 房间快照，心跳保活。桌游/回合制无需 WebRTC |
| 项目形态 | **可扩展的实时多人游戏平台**，首个玩法「你画我猜」 | 平台核心与玩法解耦（`GameModule` 契约），后续新增玩法（如谁是卧底）只需加目录并注册 |

---

## 3. 产品概述

玩家用浏览器打开网站，输入昵称后创建房间或凭房间码加入（2–8 人）。房主开始游戏后，玩家轮流担任画手，根据系统给出的词语在画板上作画，其余玩家在聊天区猜词；服务器负责倒计时、判分与回合推进，画手的每一笔实时同步给房间内所有玩家；每局结束展示排名并记录战绩。界面为明亮活泼的手绘创作工作室风格。

### 核心功能

- 首页：昵称输入、创建房间、输入房间码加入，顶部/底部导航
- 房间等待：房间码展示与复制、玩家列表、房主标识、房主开始游戏
- 对局：轮流出题作画、实时笔迹同步、画笔颜色/粗细/橡皮/清空/撤销、猜词聊天（猜中答案在聊天中隐藏）、每回合倒计时自动结算、全员猜中提前结束、计分与回合切换、最终结算排名
- 断线重连：自动恢复座位与对局画面；房主离开自动转让
- 排行榜与战绩：历史对局排名、玩家胜场与总分排行
- 玩法说明页
- 响应式布局，兼容桌面与手机浏览器

---

## 4. 技术栈（新栈）

| 层 | 选型 |
|---|---|
| 全栈框架 | Next.js（App Router，最新稳定版）+ React 19 + TypeScript（strict、`noUncheckedIndexedAccess`、禁止 `any`） |
| 样式/组件 | Tailwind CSS v4 + shadcn/ui |
| 实时通信 | Socket.IO（服务端 + 客户端），挂载在自定义 Node HTTP 服务器 `server.ts` 上（同源 `/socket.io`），单进程承载页面、API 与实时事件 |
| 数据库 | SQLite（`better-sqlite3`，文件 `data/app.db`）+ Drizzle ORM + drizzle-kit 迁移 |
| 校验 | Zod（Socket 载荷与表单输入） |
| 测试 | Vitest（纯逻辑单测）+ `socket.io-client` 集成测试 + 架构边界守卫测试 |
| 质量门禁 | 类型感知 ESLint（flat config、simple-import-sort、react-hooks/a11y）+ Prettier；根 `verify` = lint + format:check + typecheck + test + build |
| 运行/部署 | 开发 `tsx watch server.ts`；生产 `next build && NODE_ENV=production tsx server.ts`；监听 `0.0.0.0:3000` 供局域网访问；可选提供 nginx WebSocket 反代示例文档（不改系统 nginx） |

---

## 5. 架构设计

### 5.1 单进程同源

`server.ts` 创建 Node `http.Server`，请求交给 Next.js handler，同时把 Socket.IO 挂到同一端口，避免双进程 + CORS/跨端口代理。`await next({ dev }).prepare()` → `createServer(handle)` + 挂载 Socket.IO（`path: '/socket.io'`）→ `listen`；`server.ts` 纳入 tsconfig 以便 typecheck，运行时由 `tsx` 执行。

### 5.2 权威服务器 + 按玩家裁剪快照

- 房间状态保存在服务端内存 `Map`（`RoomManager`），所有客户端操作经 Zod 校验后进入游戏模块纯函数状态机，产出新状态与事件。
- 服务端按"观看者"裁剪快照后逐 socket 推送：画手能看到词语，猜词者只看到遮蔽后的字位，快照绝不包含完整 `word`，防止答案泄露。
- 纯 reducer 设计让规则可脱离 Socket 做单测。

### 5.3 游戏插件化

平台核心与玩法解耦，通过 `GameModule` 契约注册游戏（`server/games/registry.ts`）。首个实现 `draw-guess`；边界测试禁止玩法模块互相 import、禁止玩法依赖 Socket/DB。

### 5.4 笔迹高频通道与状态通道分离

- 落笔过程按约 60ms 批量广播增量笔画（`draw:stroke`）；完整状态快照仅在状态迁移与每秒倒计时时发送。
- 坐标归一化 0–1，各端按画布尺寸还原；重连时快照包含已提交笔画用于复原画板。
- 本地乐观渲染当前笔画，服务端回显按 `strokeId + authorId` 去重；撤销/清空由服务端执行并回发，保证所有人一致。

### 5.5 持久化

- 实时房间状态驻内存（服务重启后未结束对局丢失）。
- 每局结束在一个事务中写入 `matches` + `match_players`；排行榜页面由 Next.js 服务端组件直接读库；启动时自动执行幂等迁移。

### 5.6 计时与重连

- 服务端每 200ms 轮询活跃房间调用 `tick`（以 `deadlineAt` 绝对时间算剩余秒数，避免漂移），倒计时广播节流为每秒一次。
- 客户端 localStorage 保存会话 token，断线后凭 token + 房间码 `session:resume` 恢复座位；房主断开/离开自动转让。

### 5.7 性能与可靠性

- 房间查找 O(1)；快照扇出 O(房间人数)，典型 ≤8；计时循环 O(活跃房间数)；SQLite 仅在对局结束时写入。
- 笔画每笔限点数、每连接限速率、每回合笔画总量上限；昵称截断清洗、聊天限长限频。
- 全流程只由服务端判定胜负与计分；异常路径统一返回 `room:error` 错误码（房间不存在/已满/已开局、非房主开始、非画手落笔、已猜中重复猜、对局结束后操作等），不崩溃连接。
- 日志不打印词语与 token 原文。

### 5.8 架构图

```mermaid
flowchart LR
  B[浏览器 Next.js 客户端] -- HTTP/SSR --> S[server.ts 自定义 Node 服务]
  B -- Socket.IO 同源连接 --> S
  S --> P[平台核心: RoomManager / SessionStore / TimerLoop]
  P --> G[游戏模块: draw-guess + registry]
  P --> D[(SQLite + Drizzle)]
```

### 5.9 关键契约（草案）

```ts
// src/shared/game-contract.ts
export interface GameTransition<TState> {
  state: TState;
  events: GameEvent[];
}

export interface GameModule<TState, TAction> {
  readonly id: string;
  readonly minPlayers: number;
  readonly maxPlayers: number;
  createState(players: readonly PlayerSeed[]): TState;
  handleAction(
    state: TState,
    playerId: string,
    action: TAction,
    now: number,
  ): GameTransition<TState> | GameError;
  tick(state: TState, now: number): GameTransition<TState>;
  getSnapshot(state: TState, viewerId: string): GameSnapshot;
  getResult(state: TState): MatchResult | null;
}
```

```ts
// src/shared/events.ts
export interface ClientToServerEvents {
  'room:create': (p: CreateRoomPayload, ack: Ack<RoomCredentials>) => void;
  'room:join': (p: JoinRoomPayload, ack: Ack<RoomCredentials>) => void;
  'room:start': (ack: Ack) => void;
  'room:leave': (ack: Ack) => void;
  'game:action': (a: GameAction, ack: Ack) => void;
  'session:resume': (p: ResumePayload, ack: Ack<RoomSnapshot | null>) => void;
}

export interface ServerToClientEvents {
  'room:state': (s: RoomSnapshot) => void;
  'draw:stroke': (s: StrokeBroadcast) => void;
  'game:event': (e: GameEvent) => void;
  'room:error': (e: { code: RoomErrorCode; message: string }) => void;
}
```

---

## 6. 目录结构（规划）

```text
/home/student/work/project/
├── package.json / tsconfig.json / next.config.ts
├── eslint.config.mjs / prettier.config.mjs / vitest.config.ts / drizzle.config.ts
├── .gitignore / .env.example
├── server.ts                    # Next handler + Socket.IO 挂载 + 启动迁移 + 监听 0.0.0.0:3000
├── README.md / AGENTS.md
├── docs/                        # architecture.md / game-rules.md / status.md / plan.md
├── plans/roadmap.md
├── drizzle/0000_init.sql        # 初始迁移（matches、match_players）
├── data/.gitkeep                # SQLite 数据目录（.db 不入库）
├── src/
│   ├── app/                     # layout / page / room/[code] / leaderboard / how-to-play / api/health
│   ├── components/              # ui/(shadcn) layout/ lobby/ room/ leaderboard/
│   ├── hooks/                   # use-socket / use-room / use-draw-canvas
│   ├── lib/                     # socket-client（单例）/ session / utils
│   ├── shared/                  # events / types / game-contract / room-code / games/draw-guess
│   └── server/                  # socket-server / logger / platform/(room-manager, session-store, timer-loop) / games/(registry, draw-guess) / db/(schema, client, migrate, queries)
└── tests/                       # helpers/test-server + 逻辑/计分/集成/边界测试
```

---

## 7. 设计风格与页面规划

### 7.1 风格

明亮活泼的「手绘创作工作室」风格，桌面优先并适配移动端。暖米白画纸底色（`#FFF8EC`）叠加淡点阵网格与颜料飞溅装饰；卡片 2px 粗墨线描边（`#1F1B16`）与硬偏移投影，按钮按下位移反馈，标签呈贴纸样式。主色钴蓝 `#2F5BFF`、珊瑚红 `#FF5A5F`，点缀明黄 `#FFD23F`、薄荷绿 `#2EC4B6`；字体 Nunito + PingFang SC；猜中/结算有渐变与粒子/彩带动效。

### 7.2 页面

- **首页 `/`**：顶栏 Logo「画猜派对」+ 导航（首页/排行榜/玩法说明）+ 在线房间数胶囊；Hero 大标题与漂浮词语贴纸；创建房间卡（昵称+按钮）与加入房间卡（昵称+房间码+按钮）带行内校验；三步玩法条带；底栏版权与链接。
- **房间页 `/room/[code]`**：顶栏房间码胶囊（点击复制）+ 人数 + 连接状态；等待态大号房间码、玩家座位贴纸卡、房主标识与开始按钮；对局态回合进度、倒计时环、遮蔽词语、画板 + 工具栏（8 色/粗细/橡皮/撤销/清空，仅画手可用）、玩家得分列表、聊天猜词流（猜中隐藏为星星）；结算弹层（领奖台、彩带、得分明细、再来一局/回首页）。
- **排行榜 `/leaderboard`**：前三名领奖台、完整排行表（名次/昵称/胜场/总得分/参与局数）、最近对局列表。
- **玩法说明 `/how-to-play`**：四步规则卡片、计分公式卡片、常见问题折叠面板、回首页 CTA。
- **移动端**：房间页双栏改单栏（画板在上、聊天在下），工具栏横向滚动，导航折叠为图标。

---

## 8. 测试与质量门禁

- 单测：`draw-guess.logic`（回合流转、计时、全猜中提前结束、异常动作、名次并列）、`draw-guess.scoring`（计分公式、边界值、词匹配规范化）、`boundaries`（玩法隔离与不依赖 Socket/DB）。
- 集成：`socket.integration`（双/三客户端建房、加入、作画广播、猜中、重连、房主转让），使用 `:memory:` SQLite 与随机端口，不依赖外部服务。
- 端到端/视觉：用 `playwright-cli` 验证双客户端实时对局并输出桌面/移动端截图走查。
- 门禁：`npm run verify` = lint + format:check + typecheck + test + build。
- 初始骨架安装后先验证 `better-sqlite3` 在 Node 24 下可正常加载并跑通一条单测；不并发执行 build。

---

## 9. 里程碑（待执行）

1. 搭建 Next.js + Tailwind + shadcn + Socket.IO 自定义服务及门禁脚手架
2. 定义共享契约、`GameModule` 接口、Drizzle SQLite 表结构
3. 实现实时平台核心（房间/会话重连/房主转让/计时/落库）
4. 实现你画我猜纯逻辑模块与边界守卫
5. 编写规则/计分单测与 Socket 集成测试
6. 实现手绘风首页、房间对局页、排行榜、玩法说明页
7. 用 `playwright-cli` 验证实时对局并截图走查
8. 补全文档、跑通 `verify`、按里程碑提交 Git

---

## 10. 约束与已知限制

- 不修改旧项目 `/home/student/work/PokerPlayground`。
- 不修改 git config；提交前提醒用户配置仓库级 `user.name` / `user.email`。
- 仓库在 F 盘（9p 挂载），`npm install` / build 偏慢，避免并发 build。
- 实时状态存内存，服务重启后未结束对局会丢失（文档需明确说明）。
- 本机无浏览器，视觉验收依赖 `playwright-cli` 自带浏览器或用户在真实浏览器查看。
