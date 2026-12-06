# 编码代理工作约定

本文件给在本仓库里写代码的代理。内容摘自 [docs/plan.md](./docs/plan.md)（开发大纲 v0.2）。大纲没有写的流程，不要自行添加。

## 当前开发入口

核心盒、Weald 与 Cove 均已集成至 `origin/main`；Warrens 在 `origin/warrens` 上推进（完成后合入 `origin/main`）。扩展任务从所属分支开始，PR 的目标分支也选所属分支。

Weald 扩展按 Kyries 已确认的 [开发计划](./docs/plans/weald-development-plan.md) 顺序推进。新 session 先读该文档的“当前进度与下一步”，核对工作区后接续最早未完成步骤；结束前更新进度、待确认项、下一步和验证结果。

新增、修改或解耦内容数据时，按[内容图标语义、裁定引用与效果解耦规范](./docs/plans/content-icon-semantic-workflow.md)执行。R/Q 裁定历史归档在文档，代码、行为测试和运行时目录使用明确的语义与状态。旧格式兼容按同一规范处理。

## 命名规范（必读）

新增或修改任何 `packages/data` 的 raw / normalized / engine ID 前，先读
[docs/id-naming-rules.md](./docs/id-naming-rules.md)。这是必读规范，不是建议：

- 房间族（`room` / `room_tile` / `stygian_room`）按房间号命名：
  `room:weald:06`、`room_tile:darkest:01`；不写 `:front` / `:back`。
- 其他核心/分包内容按页码命名：
  `<category>:pNNN[:face]` / `<category>:<pack>:pNNN[:face]`。
- 18 名英雄带固定编号 `h01`–`h18`，ID 保留归类 pack（如
  `hero_stat:weald:h17:p034:front`、`hero_skill:musketeer:h18:p358`）；
  pack 只用于归类，所有英雄始终可选，不按勾选的内容包过滤。
- 一个实体只有一个 canonical ID；交叉引用和存档只写 canonical ID。
- 新内容必须按规范命名，并带 schema / 测试校验；不符合规范的 ID 不合入。
- 旧 ID 按规范 §8 分批迁移；迁移完成前不要新增旧形式。

Cove／Warrens 新增或调整内容数据时，先读并遵循[内容数据文件命名与结构规范](./docs/content-data-conventions.md)。

## 项目目标与范围

- 从零做《暗黑地牢桌游》网页客户端。先做核心盒（遗迹 Ruins + 最暗地牢 Darkest Dungeon），走通完整战役，再按地点扩展。
- 默认顺序：Weald → Cove → Warrens → Crimson Court → The Color of Madness → Master Webber → Butcher's Circus（PvP）。Musketeer 已由 R-200 覆盖 R-008，纳入正式英雄与英雄选池；Weald 与 Cove 已并入主干；Warrens 仅含部分原型与内容包登记，地点战役尚未开放。
- 首版只做单设备、1–4 人轮流操作（hot-seat）、英文卡面 + 中文 UI。
- 不在首版范围：联机多人、手机端深度适配、完整中文化卡面、动画与音效、AI 托管英雄、成就与统计。

## 技术栈与计划中的仓库结构

沿用大纲 §3.1、§3.2。Phase 0 已建立下面的代码目录。

- Vite + React + TypeScript + Tailwind CSS。
- 引擎状态是不可变数据。UI 用 Zustand，只订阅状态、派发命令。
- Zod 校验数据 schema 和存档 schema。
- Vitest 做引擎单元测试和场景测试。Playwright 每个阶段只做 1–3 条关键路径冒烟。
- pnpm workspaces（或 npm workspaces）、ESLint + Prettier。GitHub Actions 跑 typecheck、lint、test、build。
- 流程状态默认用判别联合 + reducer。只有最外层流程需要可视化时才考虑 XState。

```
packages/engine/     # 纯 TypeScript 规则引擎，不依赖 React / DOM
  src/shared/        # 与包无关的机制（rng、command、battle、dungeon、hamlet、quest、trinkets）
  src/core/          # 核心盒内容（ruins、darkest、heroes、bosses）
  src/weald|cove|warrens/  # 各扩展包内容（含 bosses/）
  tests/             # 与 src 镜像的测试目录
packages/data/       # Zod schema + 规范化游戏数据 JSON
  src/<pack>/<type>/ # schema 用原名，构建器用 *.build.ts
  src/shared/        # 跨包基础设施（build、write、extract、dictionary）
  src/core/heroes/annotations/  # 一个 hNN 模块：entries + fixes，key 用 canonical ID
  tests/             # 与 src 镜像的测试目录
  extract/ normalized/  # 原始与归一化 JSON（按 corebox / extension/<pack> 分）
apps/web/            # React + Tailwind UI
  e2e/core|weald|cove/  # Playwright 冒烟按包分组
tools/pipeline/      # 印刷 PDF 导出与切图、转录辅助、校验、抽检页
docs/spec/           # 规则规格书（中英术语对照，标页码）
docs/phases|handoffs|plans|reviews/  # 批次记录、交接、计划、审阅
docs/rulings.md      # 本项目裁定
docs/data-legend.md  # 卡面图标图例
```

目录约定：**包是第一层，包内按类型分目录**（heroes / monsters / rooms / tiles / quests / curios / trinkets / bosses / hamlet）；
与包无关的机制放 `shared/`。**测试一律放 `packages/<pkg>/tests/`，不进 `src`**；移动测试后要确认
`tsconfig.json` 的 `include` 同时含 `src` 与 `tests`。详见 [docs/repo-layout.md](./docs/repo-layout.md)。

英雄注解层按 2026-11-26 目标模式：一个 `hNN-*.ts` 只导出一个 `hNN` 模块，数据放 `entries`，
逐卡修正放 `fixes`；所有 entry / fix key 用 canonical `hero_skill:<pack>:hNN:pNNN`。
不要新增 `switch (card.id)`、各英雄自己的 `assertX` 或跨英雄中央表；共享 runner 在
`annotations/patch-helpers.ts`。详见 [annotations/README.md](./packages/data/src/core/heroes/annotations/README.md)。

核心规则说明书现行稿为 [docs/spec/core-rules-spec-v0.3.md](./docs/spec/core-rules-spec-v0.3.md)（v0.3，已按现行裁定更新，**已复核 2026-11-22**；检查点 ① 已结案）。v0.2 历史快照见 [docs/spec/core-rules-spec-v0.2.md](./docs/spec/core-rules-spec-v0.2.md)。大纲 §3.2 中的 `docs/rules-spec/` 指的是同一份规格书；正式稿放在 `docs/spec/`。

## 规则引擎

- 纯函数、确定性，不依赖 React / DOM。d10、探索骰、补给骰、死门骰、洗牌都走可设种子的 RNG。
- 同样的种子 + 同样的命令序列 = 同样的结果。
- 存档 = 初始种子 + 命令日志（Phase 4 另加快照和版本号）。
- `applyCommand(state, command) → { state, events[], pendingChoice? }`。需要玩家决策时返回 `PendingChoice`，UI 只呈现选项。
- 效果用数据驱动的原语和触发钩子。Boss 专属逻辑可以每个 Boss 一个 TypeScript 模块，不必塞进 DSL。
- 规则书中的例子做成黄金测试。

## 规则来源

按大纲 §2.3、§7，并经 [docs/rulings.md](./docs/rulings.md) 的 R-001 修订，优先级为：

1. 官方规则书（核心盒与各扩展 PDF）。规格书写条目时标页码，并对照页面图像；文字提取会丢掉图标。
2. [docs/rulings.md](./docs/rulings.md) 里 Kyries 拍板的本项目裁定。

不使用模组 FAQ 或设计师 FAQ（R-001）。

规则有歧义时不要自己发明规则或数值。先查 `docs/rulings.md`。没有裁定，就在 PR 里提出待确认项（沿用 `Q-xx`），不要按猜测实现。印刷 PDF 只提供卡牌文字和数字，不能用来补规则。卡面上没有标签的数字和图标，等图标图例确认后再命名。

## 美术与版权

- 仓库保持私有。美术版权属于原游戏和桌游发行方。
- 本地印刷 PDF 是美术与卡牌数据的唯一来源；从 PDF 导出的 PNG 只进本地缓存（`.cache/`），不提交。TTS 创意工坊资源不再使用。
- 需要图片时用本地私有缓存或占位图，缓存不进仓库。

## 旧仓库

`Alpaca-go/darkest-dungeon-boardgame` 只作参考，不复制代码，也不在它上面重构。大纲 §1.6 点名的定义，以及种子化先攻、`PendingChoice`、存档回放，可以交叉核对。不要搬它的 evidence / proof 证据链。规则来源以 [docs/rulings.md](./docs/rulings.md) 的 R-001 为准：只认官方规则书，不使用 FAQ。

## 开发命令

Node.js `24.21.0`（`.nvmrc`）和 pnpm `12.9.1`（根目录 `packageManager`）。

```bash
pnpm install
pnpm dev            # 启动 apps/web（默认端口 8080）
pnpm typecheck
pnpm lint           # ESLint、Prettier、包结构、文档链接与图标索引校验
pnpm format
pnpm test           # 全仓单元测试（engine / data / web / pipeline）
pnpm test:e2e       # Playwright E2E
pnpm test:e2e:preview # 生产预览冒烟
pnpm build
```

## 质量闸门

- 提交前跑相关定向测试、`pnpm typecheck`、`pnpm lint`，涉及前端时跑 `pnpm build`。
- 每个阶段末尾加 1–3 条 Playwright 冒烟，不做无节制的全量回归墙。
- 不建立旧仓库那种 evidence / proof JSON 证据链。

## PR

- 小 PR：一个主题。有效改动建议不超过 600 行。
- 描述用中文，写清改动、测试和已知限制。
- 涉及规则的 PR 要引用规格书条目（含页码）或 `docs/rulings.md` 的编号（`R-xxx`，或尚未裁定的 `Q-xx`）。
