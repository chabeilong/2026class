# 阶段计划

## 第一阶段：项目初始化 ✅ 已完成

**交付**

- [x] 仓库结构：`frontend/`、`backend/`、`docs/`、`plans/`
- [x] 前端工程：Vite + React 19 + TypeScript + Tailwind CSS v4
- [x] 后端工程：NestJS 12 + TypeScript 6 + TypeORM 1.1（按需接入）
- [x] 前后端 REST 打通：`/api/health`、`/api/games`、各游戏 `/rules`
- [x] ESLint（扁平配置）+ TypeScript 严格模式
- [x] `AGENTS.md` / `README.md` / `docs/*` / `plans/*`
- [x] `backend/.env.example` 与本地 `.env` 模板

**验收**

```bash
npm run verify   # lint + format:check + typecheck + build
```

打开 `http://localhost:5173`，页面顶部显示「后端正常」。

## 第二阶段：21 点完整可玩

**范围**

- [x] 后端 `blackjack` 模块：多回合双方抽牌、首回合加抽、弃牌重抽、A 值计算、爆牌与点数胜负判定
- [x] 对局状态管理（服务端内存 Map 持有权威状态，前端只提交操作意图）
- [x] 前端牌桌交互：开局、加抽、下一回合抽牌、弃牌重抽、重新开始、结果展示
- [x] 数据库：`player`、`game_record` 表 + 迁移脚本，胜负统计接口（经 TypeORM Repository）

**已定**

- 首期不做用户/登录体系，`player` 仅保存「本机玩家」占位记录
- 对局状态放服务端内存 Map，不引入 Redis

**验收**

- [x] 规则单测覆盖：爆牌、双方同时爆牌、牌堆耗尽结算、A 的 1/11 切换、平局
- [x] 异常操作验证：对局结束后操作、重复加抽、重复弃牌重抽
- [ ] 实际完成至少 10 局对局（狗粮测试），战绩正确落库

## 第三阶段：跑得快 + 能力复用

**范围**

- [x] 独立规则文档 `docs/running-fast-rules.md`（发牌数量、首出规则、完整牌型与比较规则）
- [x] 后端 `running-fast` 模块：牌型识别、大小比较、回合推进、电脑玩家简单策略
- [x] 前端：三家座位、手牌选牌、出牌/过牌（提示需后端接口，暂不实现）
- [x] 与 21 点对比，提炼真正共用的能力：牌堆与洗牌放入 `common/cards/`，对局记录写入由 `game-record` 模块统一提供

**约束**

- 不提前建设游戏引擎抽象；只在两处实现中出现稳定共性后再提炼
- 新增 `running-fast` 后，21 点功能必须保持正常

## 第四阶段：集成与验收

- 全量 lint / format:check / typecheck / build
- 两个游戏各自完成对局狗粮测试
- 异常路径与边界情况修复
- 文档回填：`docs/architecture.md` 同步实际模块与接口

## 第五阶段：斗地主 ✅ 已完成

**范围**

- [x] 独立规则文档 `docs/doudizhu-rules.md`（54 张牌、叫分、完整牌型与比较规则）
- [x] 后端 `doudizhu` 模块：54 张牌堆、牌型识别与比较、叫分与出牌状态机、电脑策略
- [x] 前端：叫分、底牌、三家座位、手牌选牌、出牌/过牌、大小王展示（提示功能暂不实现）
- [x] 战绩接入 `game_record`，大厅目录、接口表与架构文档同步

**约束**

- 新增 `doudizhu` 后，21 点与跑得快功能必须保持正常
- 三个游戏模块之间不得互相 import

**验收**

- [x] 规则单测覆盖牌型识别、比较、叫分、地主归属、过牌、炸弹/王炸与结束拦截
- [x] 前后端 lint / typecheck / build 通过，后端单测 32 条全部通过
- [ ] 实际完成多局斗地主体验，确认叫分、出牌节奏与电脑强度

## 第六阶段：代码质量门禁 ✅ 已完成（2026-12-04）

**范围**

- [x] 两端 ESLint 类型感知（`projectService` + `recommendedTypeChecked`），后端测试文件纳入 lint
- [x] 命名 / 复杂度 / 文件行数 / 项目不变量（`synchronize`、`process.env`、`dangerouslySetInnerHTML`）守卫
- [x] prettier 接入（`eslint-config-prettier` 关闭格式规则，`format:check` 独立守护）
- [x] 前端 React / jsx-a11y / hooks / refresh；两端 `simple-import-sort`
- [x] 两端 `noUncheckedIndexedAccess`，并收窄存量 23 处类型错误
- [x] 根 `npm run verify` 一条命令跑完四道门禁；`.eslintcache` 已忽略

**验收**

- [x] `npm run verify` 全绿（后端 lint 含 `test/**/*.cjs`）
- [x] 后端单测 38 条全部通过（12 + 8 + 12 + 6）
- [ ] 接入 CI / 提交钩子（见 `docs/status.md` 第 8 节第 13 项）

## 后续阶段

按同一模块模式增加新玩法（如德州扑克），每次新增后回归已有游戏。
