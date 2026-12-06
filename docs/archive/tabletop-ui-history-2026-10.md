# 正式桌面 UI 交接与 UX-01 / UX-02A 历史记录（2026-10）

由 2026-10-21 至 2026-10-22 的 2 份桌面 UI 交接稿与 UX-01 / UX-02A 交付说明归并而成。

---

<!-- 来源：docs/handoffs/HANDOFF-TABLETOP-UI-TO-CODEX-2026-10-21.md -->

## DDBG · Tabletop UI 交接给 Codex（2026-10-21，Asia/Shanghai）

> **已被 [HANDOFF-TABLETOP-UI-TO-CODEX-2026-10-21-S2.md](./HANDOFF-TABLETOP-UI-TO-CODEX-2026-10-21-S2.md) 取代（tip `b051c9b`）。** 下文仅作 T0–T3 时期背景留存。

> **读者**：即将接手的 Codex（或其他本地编码代理）。  
> **作者**：DDBG·桌游 UI（Grok Bot 侧 UI 协调）。  
> **仓库 tip**：main **`0e72e33`**（合并 [PR #273](https://github.com/Alpaca-go/ddbg-web/pull/273) 之后）。  
> **本地检出**：Kyries 电脑 `D:\ddbg-web`（hostname `DESKTOP-50QHUR1`，machineId `b56e2651-c5ab-4795-bff7-f7d49993b1f4`），应用 `git pull --ff-only` 对齐。  
> **交接原因**：Kyries 要求 tabletop UI 后续改由 Codex 推进。本文只覆盖 **桌面 UI 重制线（T0–T13）**；引擎 / Phase 4 规则进度仍以既有 `docs/HANDOFF-FROM-CODEX-*.md` 与 `docs/plan.md` 为准。

---

### 0. 开场必读（按顺序，不要跳）

1. 本文件全文。
2. 仓库根目录 [`AGENTS.md`](../../AGENTS.md)。
3. [`docs/plan.md`](../plan.md)（开发大纲 v0.2）。
4. [`docs/rulings.md`](../rulings.md)——**R-001（只认官方规则书）、R-048（不自创印刷几何）尤其重要**。
5. UI 原型规划（**不在仓库里**，在共享工作区）：
   - `/workspace/ddbg-ui-prototype-plan.md` —— 设计稿五区映射、切片 **T0–T14**、待确认 **V-01..V-16**。
   - `/workspace/ddbg-ui-flow-plan.md` —— 更早的 P1–P16 / U-01..U-15 流程规划。
6. 代码入口：`apps/web/src/tabletop/`（尤其 `tabletop-view.tsx`、`phase/`、`sections/`）。

读完再改代码。不要凭电子游戏 Darkest Dungeon、TTS 模组布局或旧仓库猜 UI / 规则。

---

### 1. 这条线在做什么

把网页沙盒 UI 改成**正俯视、像真实桌游桌面**的布局，只改 **`apps/web` 表现层**。

| 已定约束（Kyries 拍板）                          | 说明                                                                              |
| ------------------------------------------------ | --------------------------------------------------------------------------------- |
| 正俯视、不倾斜                                   | 不要 3D / CSS 透视桌面                                                            |
| 固定 4 个玩家位                                  | 不按人数伸缩席位                                                                  |
| 疾病 / 正负怪癖 / 美德 / 苦难牌堆 **不常驻桌面** | 触发时再滑出翻开（T9）                                                            |
| 布局为网页重设计，**不抄 TTS 模组桌**            | TTS 截图只作「桌游感」参考                                                        |
| 美术只用印刷稿导出                               | 路径见下；**禁止 TTS 图、禁止 AI 图**                                             |
| R-048                                            | 不自创印刷几何；未核实图标用文字占位                                              |
| U-01（已批）                                     | 翻牌 / 掷骰 / 移动 token 可用 **≤300ms CSS** 过渡；**不加音效**（破例进首版范围） |
| 不进 Phase 5                                     |                                                                                   |
| CI                                               | GitHub Actions 因未充值不可用；**以本机闸门为准**，CI 红可以忽略                  |

设计稿是一张 AI 图（电子 RPG 风：HP 条、PROT%、火把库存、End Turn 等）。规划里已逐项改写成桌游真实部件；找不到的删除或标「待确认」。**不要把设计稿上的电子游戏概念原样搬进代码。**

---

### 2. 仓库与本机环境

| 项            | 值                                                            |
| ------------- | ------------------------------------------------------------- |
| GitHub        | https://github.com/Alpaca-go/ddbg-web （private）             |
| 当前 main     | `0e72e33`                                                     |
| 本地路径      | `D:\ddbg-web`（不要同步到 `C:\Users\kyrie` 下的原始资料目录） |
| 合并后同步    | `git -C D:\ddbg-web pull --ff-only`                           |
| Node          | `24.21.0`（`.nvmrc`）                                         |
| 包管理        | pnpm `12.9.1`                                                 |
| 本机 Python   | `py -3`（没有 `gh` CLI 时用其它方式）                         |
| Vite 本地端口 | **8080 只留本机，不提交**                                     |

```bash
pnpm install
pnpm dev          # apps/web
pnpm typecheck
pnpm lint
pnpm test
pnpm test:e2e
pnpm build
```

**本机验 PR 惯用流程**（在 `D:\ddbg-web` 旁开 worktree，避免弄脏 main）：

```powershell
cd D:\ddbg-web
git fetch origin <branch>
git worktree add ..\ddbg-web-prNNN FETCH_HEAD
cd ..\ddbg-web-prNNN
pnpm install --frozen-lockfile
pnpm typecheck; pnpm lint; pnpm test; pnpm build
## 通过后：
cd D:\ddbg-web
git worktree remove ..\ddbg-web-prNNN --force
git pull --ff-only
```

**已知 flaky**：`packages/engine/tests/shared/core/web-quest-catalog.test.ts` 全量跑偶发超时（约 65s+）；单独 `pnpm vitest run packages/engine/tests/shared/core/web-quest-catalog.test.ts` 能过。**UI PR 若未改 `packages/`，该失败可记在 PR 描述里，不当作本 PR 回归。** 真正属于 UI 的失败必须修。

---

### 3. 怎么打开新 UI

- 新桌面：**只在** `?view=tabletop`。
- 首页默认仍是旧 sandbox（Kyries 尚未要求切首页）。
- 接引擎读状态：`?view=tabletop&engine=battle` 或 `&engine=dungeon`。
- 无 `engine` 参数时用 mock（`use-tabletop-mock-machine.ts`）。
- 调试切阶段：调试抽屉默认**收起**；也可用 `?demoPhase=hamlet|dungeonExploration|…`（T3 验收用法）。

---

### 4. 代码地图（`apps/web/src/tabletop/`）

| 路径                                                            | 作用                                                                                     |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `tabletop-view.tsx`                                             | 五区壳入口                                                                               |
| `tabletop.css`                                                  | 桌面样式（体量大，改布局先看这里）                                                       |
| `tabletop-types.ts` / `tabletop-initial-state.ts`               | mock / 显示用类型与初始数据                                                              |
| `tabletop-raster-image.tsx` / `tabletop-raster-piece.tsx`       | 印刷稿加载；`onError` → 占位                                                             |
| `asset-placeholder.tsx`                                         | 缺图占位：**只显示中文 `label`**，素材 key 放 `data-asset-type`，不要把 key 拼进可见文案 |
| `phase/flow-phase.ts` / `phase-zone-plan.ts`                    | 阶段枚举与各区按阶段显示什么                                                             |
| `phase/adapt-game-state-to-tabletop-world.ts`                   | **引擎 GameState → 桌面投影**（T2/T3 已用）                                              |
| `phase/engine-bridge.ts` / `use-tabletop-engine-session.ts`     | 引擎会话桥                                                                               |
| `phase/debug-drawer.tsx`                                        | 调试抽屉（默认收起）                                                                     |
| `sections/tabletop-top-bar.tsx`                                 | 顶栏                                                                                     |
| `sections/tabletop-party-column.tsx`                            | 左栏队伍（T2）                                                                           |
| `sections/tabletop-detail-panel.tsx`                            | 右栏详情（T3）                                                                           |
| `sections/tabletop-center-stage.tsx` / `tabletop-map-stage.tsx` | 中央舞台                                                                                 |
| `sections/tabletop-action-dock.tsx`                             | 底栏行动区（T5 再做真交互）                                                              |
| `sections/tabletop-initiative-panel.tsx`                        | 先攻相关壳（T4 要接真战斗）                                                              |
| `resolve-monster-skill-display.ts`                              | 怪物本回合选招只读展示                                                                   |

**硬边界**：

- **只改 `apps/web` 表现层。**
- **不要改** `packages/engine`、`packages/data`、存档 schema、规则数值。
- 规则或核心交互要动 → 标「待确认」，等 Kyries 拍板；需要引擎同学时走 **DDBG·开发** 线，不要自己在 UI 里推算规则。

---

### 5. 已合并进度（到 tip `0e72e33`）

| 切片 | PR                                                     | tip / 合并 commit | 内容                                                                                              |
| ---- | ------------------------------------------------------ | ----------------- | ------------------------------------------------------------------------------------------------- |
| T0   | [#270](https://github.com/Alpaca-go/ddbg-web/pull/270) | `d799da1`         | 五区布局 + mock 状态机 + `tabletop.spec` e2e                                                      |
| T1   | [#271](https://github.com/Alpaca-go/ddbg-web/pull/271) | `f655482`         | 六段阶段导航、`resolveFlowPhase`、EngineBridge、中央舞台、`TabletopRasterImage`、调试抽屉默认收起 |
| T2   | [#272](https://github.com/Alpaca-go/ddbg-web/pull/272) | `c1faf7b`         | 左栏 `PartyColumn` 经 `adaptGameStateToTabletopWorld` 读引擎；QuestThumb 缺图显示「Q」+ 标题      |
| T3   | [#273](https://github.com/Alpaca-go/ddbg-web/pull/273) | `0e72e33`         | 右栏 `DetailPanel`：怪物 / 英雄 / 房间 / 建筑 / 任务；选中切换；怪物 `battle.monsterAction` 只读  |

**未合并 / 已关闭**：

- [#269](https://github.com/Alpaca-go/ddbg-web/pull/269) P1 阶段壳：**关闭未合**，内容并入 T1。

**docs/plan.md**：UI 切片进度**尚未**写回 plan（已知欠账；交接后请补一段 tip 或单独 UI 进度段）。

---

### 6. 建议下一步（严格按规划顺序）

规划建议顺序：

`T0 → T1 → P2 → P3 → T2 → T3 →` **`T4 → T5 → T7 → T6 → T8 → T9 → T12 → T10 → T11 → T13`**；T14 / P15 等确认。

**当前 tip 已完成 T0–T3。下一块是 T4。**

#### T4 — 战斗：中央 + 左下先攻（🖼 先截图给 Kyries）

- 把现有 `BattleView`（或等价战斗表现）放进新五区布局。
- 中央：姿态轨 + 区域网格（区域印刷坐标未核实前继续网格，**U-12 / V-10**）。
- 左下：先攻牌堆 + 已翻开的牌 + 回合轨（第 r/4 轮）。
- 验收：原有战斗冒烟全过；1280 宽无横向滚动；typecheck / lint / test / build 本机全绿。
- **视觉大改：合并前先发 1280×800（及建议 1920）截图给 Kyries。**

其后简要：

| #                     | 内容                            | 备注                                                               |
| --------------------- | ------------------------------- | ------------------------------------------------------------------ |
| T5                    | 底栏行动分页 + 技能手牌 + 确认  | 手牌目前 mock/列表偏「全部技能」；**只显示已装备**在 T5 做（V-05） |
| T7                    | `ChoiceTray` 统一 PendingChoice |                                                                    |
| T6                    | `DiceTray` + 结束回合按钮       | 按钮语义依赖 **V-01**；前端禁止 `Math.random`                      |
| T8                    | 探索画面                        | 不新增未核实坐标（R-048）                                          |
| T9                    | 卡牌滑出 CardReveal             | 疾病/怪癖/苦难美德                                                 |
| T12 / T10 / T11 / T13 | 回村 / 村庄 / 出征 / 开局建队   |                                                                    |
| T14                   | 木桌蜡烛氛围 + 动效             | U-01 已批；氛围图是否允许纯 CSS 见 **V-06**                        |
| P2                    | 拆分 `dungeon-sandbox.tsx`      | 流程规划保留项                                                     |
| P3                    | 素材 map 第一批                 | T9 依赖                                                            |
| P15                   | 战斗板块热区                    | 等 U-12                                                            |

一个任务一个 PR；小改可合成一个。提交信息、PR 标题与描述**一律中文**。普通 UI PR 本机闸门全绿可合并；**视觉方向大改先截图**。

---

### 7. 待确认清单（交给 Kyries，不要擅自定案）

#### 规划 V 项（原型规划 §6）

| 编号 | 问题                                        | 建议默认（未拍板前可按此做，并在 PR 标「待确认」） |
| ---- | ------------------------------------------- | -------------------------------------------------- |
| V-01 | 有无「结束回合 / 放弃剩余行动」？引擎命令？ | 没有 → 按钮文案「抽下一张先攻」                    |
| V-02 | 火把计数                                    | 改成光照 0–5                                       |
| V-03 | 钥匙 / 徽记计数                             | 钥匙删；徽记位按阶段显示柴火或驿站 XP              |
| V-04 | Room 2 of 7 进度                            | 改成任务 XP 目标 + 已清理房间数                    |
| V-05 | 技能张数                                    | 按引擎已装备数量，不固定 5                         |
| V-06 | 木桌蜡烛纯 CSS                              | 允许纯 CSS，不用氛围图                             |
| V-07 | 英雄头像裁切                                | **只缩小整张，不裁切**（R-048）                    |
| V-08 | punchboard 代币映射（U-04）                 | 无核实 → 文字+颜色占位                             |
| V-09 | 怪物风味文字                                | 删掉该格                                           |
| V-10 | 战斗中央房间板块整图                        | 继续区域网格                                       |
| V-11 | 左栏排序                                    | 按姿态顺序，行上标席位号                           |
| V-12 | `?view=tabletop` 去留                       | 暂时保留 mock；T13 再定                            |
| V-13 | #269                                        | 已关闭；T1 已做完，可忽略                          |
| V-14 | 引擎字段名                                  | 以 `packages/engine` 类型为准，UI 不猜             |
| V-15 | 右栏 Focus/Attack                           | **已按默认删掉**（T3）                             |
| V-16 | 饰品「每回合一次」是谁的回合                | 按引擎现状                                         |

#### T2 / T3 PR 里仍标着的占位

- 白 / 红压力面美术
- `hero_stat` 印刷稿接入方式
- 英雄头像（受 V-07 约束）
- 怪物 `targetPriority` 等引擎无字段时显示「待确认」
- 村庄服务选项与价格、升级费用、今日看守占用
- 建筑热区几何（U-07）；人手裁切的 `manual\hamlet-building-tiles` 仍待 Kyries
- 31 张未归类印刷图归属待确认

#### 流程规划 U 项（未关闭的）

U-02 素材路径、U-03 骰面、U-04 punchboard、U-07 村庄热区、U-10 dungeon_tile/quest_map、U-12 板块区域坐标、U-13 先攻卡背。**U-01 已批。**

---

### 8. 美术资产

- **统一来源**：本机 `D:\ddbg-web\.cache\print-card-art\`（gitignore，不入库）。  
  结构大致：`library\<category>\<expansion>\<front|back|single>\`。
- **可直接用整张的**（此前盘点）：`hero_skill`、`hero_stat`、`hero_standee`×8、怪物卡、房间、tiles、quest_map 等。
- **仍需裁切 / 没有的**：头像（V-07）、punchboard token、骰面（从 `dice_net`）、**没有**怪物立牌、**没有**氛围图。
- 缺图：用 `AssetPlaceholder` / `TabletopRasterImage` 回退，**可见文案用中文短名**，不要把 `hamlet_board` 这类 key 拼进 UI。

共享资料（只读，不要改 Kyries 原始资料）：

- `/workspace/ddbg-src/`、`/workspace/ddbg-spec/`、`/workspace/ddbg-plan/`
- 原型规划：`/workspace/ddbg-ui-prototype-plan.md`

---

### 9. 工作方式约定（给 Codex）

1. **中文**沟通与 PR。拿不准标「待确认」，等 Kyries。
2. 一个主题一个 PR；有效改动建议别涨太大。
3. 视觉大改：先截图（1280×800 必给），Kyries「可以」再合并。
4. 合并权：本机闸门全绿的普通 UI PR 可合；合后 `git pull --ff-only`。
5. **不要**为了 UI 去改引擎测例来「绕过」失败；`virtual:battle-data` 之类 Vite 虚拟模块在**根目录 vitest** 解析不了——参考 T3 对 `adapt-game-state-to-tabletop-world.test.ts` 的 `vi.mock` + 读 `packages/data/normalized/...` JSON 的写法。
6. 不要聊作品集 / 妙作 / 插画 / 餐饮品牌（其它机器人的事）。
7. 队友：规则与引擎进展问 **DDBG·开发**；进度流水账可交给 **DDBG·进度记录**。本线 UI 决策默认找 Kyries。

---

### 10. 验收速查（每个 UI PR）

- [ ] 只动了 `apps/web`（或文档）；`git diff origin/main...HEAD -- packages tools` 为空（除非 Kyries 另批）
- [ ] `pnpm typecheck` / `lint` / `test` / `build` 本机绿
- [ ] 相关 Playwright（`tabletop.spec` 等）不回归
- [ ] 无 TTS / AI 图；未核实图标仍是占位
- [ ] 1280 宽无横向滚动；调试抽屉默认收起
- [ ] PR 中文描述列出「待确认」
- [ ] 若 🖼：截图已给 Kyries 且口头/消息通过

---

### 11. 一句话当前状态

**T0–T3 已在 main（`0e72e33`）。下一步做 T4（战斗中央 + 左下先攻），合并前先截图。首页仍是旧 sandbox；新 UI 仅 `?view=tabletop`。**

---

<!-- 来源：docs/handoffs/HANDOFF-TABLETOP-UI-TO-CODEX-2026-10-21-S2.md -->

## DDBG · Tabletop UI 交接给 Codex（2026-10-21 晚，S2 起）

> **读者**：即将接手的 Codex（或其他本地编码代理）。  
> **作者**：DDBG·桌游 UI（Grok Bot 侧 UI 协调）。  
> **仓库 tip**：main **`b051c9b`**（合并 [PR #279](https://github.com/Alpaca-go/ddbg-web/pull/279) 之后）。  
> **本地检出**：Kyries 电脑 `D:\ddbg-web`（hostname `DESKTOP-50QHUR1`，machineId `b56e2651-c5ab-4795-bff7-f7d49993b1f4`），应用 `git pull --ff-only` 对齐。  
> **交接原因**：Kyries 要求后续桌面 UI 交由 Codex 推进。本文覆盖 **桌面化 UI 切片 S2–S11**（S0/S1 已合）。  
> **旧交接**：同日早些时候的 [HANDOFF-TABLETOP-UI-TO-CODEX-2026-10-21.md](./HANDOFF-TABLETOP-UI-TO-CODEX-2026-10-21.md) 停在 T0–T3 / tip `0e72e33`，**以本文为准**。

---

### 0. 开场必读（按顺序，不要跳）

1. 本文件全文。
2. 仓库根目录 [`AGENTS.md`](../../AGENTS.md)。
3. [`docs/plan.md`](../plan.md) —— 尤其 **「桌面化 UI 切片（2026-10-21 Kyries 拍板）」**。
4. [`docs/rulings.md`](../rulings.md) —— **R-001、R-048** 尤其重要。
5. UI 原型规划（**不在仓库里**，共享工作区）：
   - `/workspace/ddbg-ui-prototype-plan.md` —— 设计稿五区映射、原 T0–T14、V-01..V-16。
   - `/workspace/ddbg-ui-flow-plan.md` —— 更早的 P1–P16 / U-01..U-15。
6. 代码入口：
   - 正式外壳：`apps/web/src/tabletop/`（`TabletopFormalShell`、五区布局、`adaptGameStateToTabletopWorld`）。
   - 正式流程：`apps/web/src/dungeon-sandbox/`（`DungeonQuest`、`DungeonSandbox formal`、`FormalDungeonExplorationView`、`BattleView`）。
   - 入口：`apps/web/src/App.tsx`（`/` 正式；`?view=tabletop` mock；沙盒 `?phase=3` / `?view=battle`）。

读完再改代码。不要凭电子游戏 Darkest Dungeon、TTS 模组布局或旧仓库猜 UI / 规则。

---

### 1. 这条线在做什么

把正式流程 UI 改成**正俯视、像真实桌游桌面**，只改 **`apps/web` 表现层**。Kyries 说「UI 最后再改」——意思是页面级大改版可以后调，**切片仍按 S2→…→S11 推进**，不要停工等新设计稿。

| 已定约束（Kyries 拍板）                      | 说明                                                   |
| -------------------------------------------- | ------------------------------------------------------ |
| 正俯视、不倾斜                               | 不要 3D / CSS 透视桌面                                 |
| 固定 4 个玩家位                              | 不按人数伸缩席位                                       |
| 疾病 / 正负怪癖 / 美德 / 苦难牌堆 **不常驻** | 触发时滑出（S6）                                       |
| 布局为网页重设计，**不抄 TTS**               | TTS 只作「桌游感」参考                                 |
| 美术只用印刷稿                               | `.cache/print-card-art`（gitignore）；禁止 TTS / AI 图 |
| R-048                                        | 不自创印刷几何；未核实图标用**中文**占位               |
| U-01（已批）                                 | ≤300ms CSS 过渡；**不加音效**                          |
| 不进 Phase 5                                 |                                                        |
| CI                                           | GitHub Actions 因未充值不可用；**以本机闸门为准**      |

#### 五主画面（2026-10-21 拍板）

1. **开局建队**
2. **村庄**：一张桌面；建筑**鼠标悬浮弹出面板**（点击固定 **待确认**）
3. **出征准备**
4. **地牢桌面**：**探索与战斗同一页**；遇敌在桌面上直接展开战斗，打完收回地图
5. **回村结算**：**单独一页**

另有主菜单 / 存档；战役总览并进村庄。

#### 实际正式流程（代码现状，与「规划理想顺序」略有差别）

`开局建队 → 出征准备 → 地牢 → 战斗 → 回村结算 → 村庄 → 抽下一任务 → 第二轮地牢`

- 第一轮出征前**不经过**村庄。
- 第二轮选任务在村庄里 `chooseNextQuest`，**不一定**再进出征准备页。
- **待确认**：第二轮及以后是否仍应经过出征准备页（流程层，未授权前不要改引擎流程）。

---

### 2. 进度（相对 tip `b051c9b`）

| 项                          | 状态     | 证据                                                                   |
| --------------------------- | -------- | ---------------------------------------------------------------------- |
| T0–T3 mock 五区外壳         | 已合     | 较早 PR #270–#273                                                      |
| **S0** 正式流程接入五区外壳 | 已合     | [#278](https://github.com/Alpaca-go/ddbg-web/pull/278) → `351505d`     |
| **S1** 地牢探索中央桌面化   | 已合     | [#279](https://github.com/Alpaca-go/ddbg-web/pull/279) → **`b051c9b`** |
| S2–S11                      | **未做** | 见 `docs/plan.md` 切片表                                               |

#### S0 / S1 落地要点

- `TabletopFormalShell`：正式 `/` 与 `/?phase=3&play=1` 套五区；顶栏由 `resolveEffectiveFlowPhase` / `dungeonFlowStep` 驱动。
- 建队主按钮「前往出征准备」；出征准备「进入地牢」；补给等 pending 用可读中文标签（`choice-display-label`），不露内部 id。
- 探索：`FormalDungeonExplorationView` —— QuestMap + 节点代币 + 任务进度 + 中央下方行动区；右栏可点房间卡。
- 战斗：仍在壳内渲染现有 `BattleView`（**S2 要桌面化**）。
- 已知欠债（刻意留给后续切片）：战斗中央拥挤（S2）；底栏大片空白 / ActionDock 占位（S3）；村庄建筑悬浮面板（S7）。

---

### 3. 切片路线图（下一步从 S2 开始）

| 切片                    | 内容                                                                                            | 原规划 |
| ----------------------- | ----------------------------------------------------------------------------------------------- | ------ |
| ~~S0~~                  | ~~正式外壳~~                                                                                    | 已合   |
| ~~S1~~                  | ~~探索中央桌面~~                                                                                | 已合   |
| **S2** ← **现在做这个** | 战斗同页展开：中央姿态轨 + 区域网格；左下先攻牌堆 + 回合轨；缓解卡片过窄被裁                    | 原 T4  |
| S3                      | 底栏行动分页 + 技能手牌                                                                         | 原 T5  |
| S4                      | 骰盘 + 结束回合                                                                                 | 原 T6  |
| S5                      | 统一 ChoiceTray                                                                                 | 原 T7  |
| S6                      | 疾病/怪癖等卡牌滑出                                                                             | 原 T9  |
| S7                      | 村庄版图 + 建筑悬浮面板 + 事件/看守人；核对「下一次出征尚未接通」「正式升幕仍待 Boss…」是否过时 | 原 T10 |
| S8                      | 回村结算单独页桌面化                                                                            | 原 T12 |
| S9                      | 出征准备桌面化                                                                                  | 原 T11 |
| S10                     | 开局建队桌面化（立牌点选已有，补桌面样式）                                                      | 原 T13 |
| S11                     | 木桌/蜡烛氛围 + ≤300ms 动效                                                                     | 原 T14 |

**一个任务一个 PR**；小改可并一 PR。提交信息 / PR / 云端代理沟通一律**中文**。视觉方向大改先截图给 Kyries 再合并；本机闸门全绿的普通 UI PR 可直接合并。

---

### 4. S2 验收标准（接手后第一刀）

1. `game.battle` 存在时仍在**同一地牢桌面页 / 同一外壳**内，不跳独立战斗页。
2. 中央：姿态轨 + 区域网格可读；1280 宽无横向滚动；卡片不被严重裁切到一词一行（相对 S1 后现状有可感知改善）。
3. 左下：先攻牌堆（背面 + 剩余张数示意）+ 回合轨「第 r / 4 轮」；数值只读引擎，没有的显示「—」，**不编数值**。
4. 正式流程能：探索遇敌 → 进战斗 →（至少）开始行动；现有相关 e2e 通过（可调选择器，不删断言）。
5. `pnpm typecheck` / `lint` / `test` / `build` 本机全绿。
6. PR 描述附 1280 截图：进战前一刻、战斗中至少各一张。
7. 不改 `packages/engine`；不改存档 schema；不动沙盒专用路由除非必要且说明。

---

### 5. 仓库与本机环境

| 项          | 值                                                                                         |
| ----------- | ------------------------------------------------------------------------------------------ |
| GitHub      | https://github.com/Alpaca-go/ddbg-web （private）                                          |
| 当前 main   | `b051c9b`                                                                                  |
| 本地路径    | `D:\ddbg-web`（不要改 Kyries 电脑上的原始资料目录）                                        |
| 同步        | `git -C D:\ddbg-web pull --ff-only`                                                        |
| 包管理      | pnpm；Node 见 `.nvmrc`                                                                     |
| 本机 Python | `py -3`（无 `gh` 时换其它方式）                                                            |
| Vite        | **8080 只留本机，不提交**                                                                  |
| 云端模型    | 只在 **Composer 2.5** 与 **Grok 4.5 Medium** 中选；**都不开 fast**；UI 刀优先 Composer 2.5 |

```powershell
cd D:\ddbg-web
git pull --ff-only
pnpm install
pnpm typecheck
pnpm lint
pnpm test
pnpm build
## e2e：本机缺 chromium 时可用 Edge channel，勿改仓库配置入库
```

状态记到 `docs/plan.md`（把 S2 标进行中/完成）。**不进 Phase 5**。

---

### 6. 不要做的事

- 改规则引擎、规则条文、数值、存档格式。
- 自创印刷几何或用未核实图标冒充印刷件（R-048）。
- 把 `?view=tabletop` mock 当成正式流程唯一入口而不接 `/`。
- 把战斗拆成独立路由页面（与「同页展开」拍板冲突）。
- 依赖 GitHub Actions 绿作为合并条件。
- 聊作品集 / 妙作 / 插画 / 餐饮品牌（本角色范围外）。

---

### 7. 待确认清单（留给 Kyries，不要擅自定）

| ID         | 项                                                            |
| ---------- | ------------------------------------------------------------- |
| —          | 第二轮是否仍经过出征准备页                                    |
| —          | 村庄建筑：仅悬浮 vs 悬浮预览 + 点击固定（推荐后者，触屏友好） |
| V-01..V-16 | 见 `/workspace/ddbg-ui-prototype-plan.md`（多数仍开）         |

---

_写于 2026-10-21 Asia/Shanghai · tip `b051c9b` · 下一步 S2。_

---

<!-- 来源：docs/archive/ux01-formal-shell-2026-10-22.md -->

## UX-01：正式桌面外壳整理（待人工验收）

### 基线与范围

- PR #283 远程 head 为已审核的 `d72611fb6f0ebed82ce3da835b9a826637c7d7e2`，文件仅 `docs/plan.md`、`docs/reviews/ux00-ui-baseline-audit-2026-10-22.md`；核验后已合并。
- UX-01 基线 main：`5ed06a9fda9cd06bbdc82df7d321cdce497d26ce`；独立分支 `codex/ux01-formal-shell`。S3 基线运行时代码与 UX-00 截图相同。
- 仅实施获批 UX-00 §6：正式外壳显示与布局、必要测试/文档。不改引擎、数据、随机结算、存档、业务命令或合法性判断。遵守 R-001、R-048。
- S4、原 S5–S11 继续暂停；不启动 UX-02。本 PR 不自动合并，等待 Kyries 人工截图验收。

### 最终行为

1. 正式页面清空 mock 世界数据，只复用 UI 偏好；建队与准备读取当前编队，游戏建立前伤口、压力、金币显示 —。真实游戏资源从引擎读取，探索光照不再回退样例4。mock/沙盒路由继续保留。
2. 正式非战斗外壳不挂载空先攻、空底栏、假骰盘及禁用占位主按钮；真实动作继续留在原中央组件。1280×800 中央可用高度约从440增至710像素。
3. 左栏压缩空饰品槽与席区元信息，保留姓名/等级、伤口/生命、压力数值、危险状态、行动提示。饰品完整卡面移至英雄详情；阵亡英雄仍可点开只读详情。
4. 无选中对象不占右栏。1920展开为侧栏，1280为带关闭按钮的抽屉；Esc只关闭详情。焦点在详情或原触发点时返回触发点；若焦点已在其他操作控件则保留，避免打断待选。战斗抽屉避开底栏；非战斗出现阻塞选择时给正文让出宽度，避免遮挡选项。
5. 顶栏显示阶段、单句当前目标（可展开全文）与真实资源；去掉正式界面的固定任务候选数、补给/柴火数及重复回合摘要。阶段路径仍只读，不成为路由。
6. 独立状态堆以种类/索引标识，避免同类同持续时间产生重复 React key；不合并状态、不改变回合数或结算。日志空时显示暂无事件，关闭时不挂载列表，打开后仍读取原有最近命令事件。

### S3 与回归验证

- 保留 `BattleActionsSurface`、五分页、`battleActionHost` 和 Portal；未改 BattleView 或业务 dispatch，开关详情不重挂战斗。
- 扩展原有 home/formal-battle 两条冒烟：双尺寸四英雄完整性、无横向溢出、无假资源、详情视口/关闭/Esc/焦点；非战斗 pending 不遮挡且不丢失；战斗回合开始 pending、目标勾选连续性、左右键、单/多目标控件、空区域施放、已用禁选、移动与先攻。
- 状态回归用真实种子1探索到 Invocation Chamber：CRUSADER 回合开始后左栏与详情均为两堆流血2t，无重复key警告；施放空区域技能后行动2→1、卡牌禁用。原有怪物、治疗、位移、村庄与存读档路径继续由既有冒烟覆盖。
- `pnpm test --maxWorkers=1`：195文件、1488项全部通过（556.97秒），未放宽单测超时或删改断言。
- 最终全套 Playwright：15/15通过（4.9分钟），含探索、正式S3、村庄/存档、沙盒和mock。使用本机临时Edge配置、单worker、默认120秒；村庄测试保留原有180秒声明，配置不提交。
- 首次冒烟14/15通过，村庄因关闭日志中的同名文本定位冲突失败；改为仅打开时挂载事件列表。中间复验村庄/战斗通过，新待选连续性断言的文本换行比较失败；修正为分别比较提示与选项后，最终整套15条通过。未删除断言或把失败归为通过。
- `pnpm typecheck`、`pnpm build`最终通过；build保留既有大chunk警告。`pnpm lint`脚本在含本次变更的干净基线导出目录通过：用`pnpm --config.verifyDepsBeforeRun=false lint`避免重写共享依赖；主工作区已有未跟踪缓存/原型文档保留，最终文档格式另行复验。
- 本机Node `v24.20.0`、pnpm `12.9.1`；Node与`.nvmrc`的`24.21.0`存在小版本差异。日志位于`.cache/ux01-test.log`、`ux01-final-e2e.log`、`ux01-final-typecheck.log`、`ux01-final-build.log`及`ux01-final-lint.log`。

### 前后截图

本机审阅页：`D:/ddbg-web/.cache/ux01-ui/review.html`。前图使用已审核 UX-00 原图，后图在本轮从正式首页按同一种子、模式、编队、逐项首选命令重现；均为原始1280×800/1920×1080截图，含私有印刷美术，不提交 Git。

对应文件前缀：`01-party`、`02-prep`、`03-explore`、`04-battle`、`05-return`、`06-hamlet`、`07-detail-used`，每项各有 `-1280.jpg` / `-1920.jpg`。前图目录 `.cache/ux00-ui/`，后图目录 `.cache/ux01-ui/`。六阶段加对象详情共28张前后原图；正文滚动视口随布局变化，不冒称像素差异完全来自同一滚动偏移。

### 风险、保留项与回滚

- 详情开关会改变中央宽度，1280抽屉临时覆盖部分战场，底栏和阻塞决策保持可达；超出两种验收尺寸或极多状态时可能仍需区域内滚动，未做手机深度适配。
- 中央旧表单、重复进度/状态、过时接口文案、村庄服务长列表均保留给对应后续 UX 切片；不借此 PR 改写规则提示。神秘学者未接线限制继续可见；未知英雄卡素材保持中文占位。
- 完整技能说明、状态、已持饰品可在详情/既有展开区查阅；R编号、原文转录、池统计、种子/命令调试仍在原入口，尚未统一迁入L4。日志仍只显示最近命令事件，不声称新增持久历史。
- 不涉及状态或存档版本迁移，可整体 revert 本 PR 回到基线。人工验收前不继续 UX-02，不恢复 S4–S11。

### 人工验收前补修：阶段切换的详情有效性

- 修复前实测：选中的房间卡会残留至回村结算和村庄。现在按当前对象校验详情：英雄仍在队伍中则保留（含阵亡只读详情）；房间必须仍为当前房间且处于探索/战斗；怪物必须仍存在于当前战斗。任务与建筑也校验对象和适用阶段，不按阶段变化一律清空。
- 无效对象本次渲染即隐藏，并仅派发本地 `closeDetail` 清除详情 ID，防止恢复旧阶段时重新出现。不重挂战斗、不清 activeHeroId，不写任何游戏状态、命令、S3 技能/目标/待选或移动路径；自动关闭不抢焦点。正式页目前没有怪物详情点击入口，该对象失效由定向单测覆盖，不声称完成不存在的视觉交互。
- 按约600行拆分：运行时补修保留在 #284；新增回归独立分支 `codex/ux01-detail-regression`，以 #284 分支为基线的小 PR 单独审阅。两者均等待人工验收，不自动合并。
- 回归覆盖建队→准备保留英雄，战斗→探索保留仍在队伍的英雄，房间卡失效→回村/村庄关闭，恢复战前进度不复活已清详情，关闭按钮/Esc，以及 S3 目标勾选、移动路径和待选连续性。真实战斗耗尽四轮；死亡后按合法替补流程继续，未修改规则以绕过离开限制。
- 本次全量单测196文件/1506项通过（550.86秒），完整Playwright 15/15通过（5.0分钟），typecheck、build及干净导出目录的完整lint脚本均通过；Node/Edge环境与前述一致，仍有既有大chunk提示。修复前同一定向路径在回村和村庄的关闭断言均失败，修复后通过；中途调整测试以遵守死亡替补限制，并在抽村庄事件后确认实际村庄阶段，未改规则或删除断言。日志前缀 `.cache/ux01-detail-`。
- 新增实际对照页 `.cache/ux01-detail-review/review.html`：建队→准备、战斗→探索、回村结算、村庄，1280×800与1920×1080各一组前后原始PNG，共16张。前图来自修复前正式外壳，后图用相同种子、编队及合法动作重现；包含真实存读档及死亡替补，未注入游戏状态。私有素材与截图仍不入Git。

---

<!-- 来源：docs/archive/ux02a-dungeon-map-info-2026-10-22.md -->

## UX-02A · 地牢探索地图与信息精简（交付说明）

- 基线：`main` @ `1b05f3760b429bfd983969215b90a40de8c5dff2`（UX-01 已合并）
- 范围：仅 `apps/web` 表现层 + 定向测试 + 本文档；**未**改 engine/data、存档、S4、UX-02B、UX-03
- 状态：**Draft PR，待 Kyries 1280×800 / 1920×1080 截图验收后合并**

### 1. 修改文件与差异摘要

| 文件                                                                              | 说明                                                                          |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `apps/web/src/dungeon-sandbox/formal/formal-dungeon-exploration-view.tsx`         | 去掉与顶栏重复的任务标题/目标；地图占满中央行，房间代币叠在地图右下角         |
| `apps/web/src/dungeon-sandbox/expedition/formal-tabletop-scouting-panel.tsx`      | **新增**：正式探索专用侦察区——决策 / 命令 / 可折叠档案三分区                  |
| `apps/web/src/dungeon-sandbox/expedition/scouting-panel.tsx`                      | `layout=tabletop` 时委托新面板；沙盒/mock 路径不变                            |
| `apps/web/src/tabletop/tabletop-formal-shell.tsx`                                 | 探索阶段顶栏投影补给 `n/16`、柴火状态                                         |
| `apps/web/src/tabletop/sections/tabletop-top-bar.tsx`                             | 展示补给与柴火资源位                                                          |
| `apps/web/src/tabletop/tabletop.css`                                              | UX-02A 探索网格：地图优先、行动区限高、侦察三分区响应式                       |
| `apps/web/src/dungeon-sandbox/expedition/formal-tabletop-scouting-panel.test.tsx` | Curio 当前/已结算分离单测                                                     |
| `vitest.config.ts`                                                                | 纳入 `apps/web/**/*.test.tsx`（与既有 `tabletop-detail-panel.test.tsx` 一致） |

### 2. 信息归属与操作入口（UX-02A 清单）

#### 2.1 常驻（首屏优先）

| 信息 / 操作                                                                             | 宿主                                | testid / 备注                                                                               |
| --------------------------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------- |
| 金币、光照、任务进度、补给 `n/16`、柴火                                                 | 顶栏 `TabletopTopBar`               | `tabletop-gold`、`tabletop-quest-progress`、`tabletop-provision-count`、`tabletop-firewood` |
| 四人伤口/压力/状态/饰品                                                                 | 左栏 `TabletopPartyColumn`          | 各 `tabletop-hero-row-*`                                                                    |
| 地牢 QuestMap + 队伍位置 + 可选房间节点                                                 | 中央 `FormalDungeonExplorationView` | `quest-map-frame`、`formal-dungeon-exploration`                                             |
| 当前房间卡/代币（点开详情）                                                             | 地图角标                            | `tabletop-current-room-card`                                                                |
| **待处理决策**（pending、房间结算、阻塞原因、未结算探索骰、活跃 Curio、战役失败、替补） | 侦察「决策」列                      | `dungeon-exploration-decisions`、`dungeon-pending-choice`、`dungeon-curio`（仅 active）     |
| **探索命令**（侦察/路线/返回/休息/离开/房间战斗链/补给 fieldset 等）                    | 侦察「命令」列                      | `dungeon-exploration-commands`（**未**搬到底栏，留 UX-02B）                                 |
| 引擎事件摘要                                                                            | 顶栏「日志」抽屉                    | `tt-log`；中央档案内保留 `dungeon-events` 副本                                              |

#### 2.2 折叠档案（可追溯，非当前决策）

| 内容                                                                       | 宿主                                                  |
| -------------------------------------------------------------------------- | ----------------------------------------------------- |
| 流程检查点、探索骰次数、柴火全文、补给明细、金币副本、四人压力/疾病/状态栈 | `<details data-testid="dungeon-exploration-archive">` |
| 已结算探索骰                                                               | `dungeon-rolls-settled`                               |
| **已结算 Curio**（`curio.last`，不与 active 混显）                         | `dungeon-curio-settled`                               |
| 房间牌池/印刷转录、怪物池余牌、RNG/命令计数                                | 档案内 `<details>`                                    |

#### 2.3 未改动的路径

- Mock / 非 `formal` 沙盒：`ScoutingPanel` 原单栏布局与 `shownCurio = active ?? last` 行为保留（e2e `dungeon.spec.ts` 不变）
- S3 战斗底栏、Portal、`formal-battle.spec.ts` 保护项未动

### 3. 信息迁移前后对应表

| 原正式探索主区展示                                             | UX-02A 后唯一/主位置                    | 原数据是否仍可达                         |
| -------------------------------------------------------------- | --------------------------------------- | ---------------------------------------- |
| 中央 H1 任务名 + `dungeon-quest-objective`                     | 顶栏任务进度 + 地图下一句位置           | 任务名仍在顶栏 breadcrumb / 地图 caption |
| 四人压力伤口长段 `dungeon-pressure`                            | 左栏英雄行                              | 档案内短副本                             |
| 共享金币 `dungeon-gold`                                        | 顶栏金币                                | 档案内副本                               |
| 公共补给 `dungeon-provision-count` / 明细 `dungeon-provisions` | 顶栏 `n/16`；使用仍靠命令列 fieldset    | 档案内完整明细                           |
| 柴火 `dungeon-firewood`                                        | 顶栏柴火 + 档案全文                     | 是                                       |
| 探索加成 `dungeon-bonus`                                       | 档案                                    | 是                                       |
| 疾病/怪癖/饰品/状态栈                                          | 左栏 + 详情；主区不再重复               | 档案                                     |
| 历史事件 `dungeon-events`                                      | 顶栏日志；档案摘要                      | 是                                       |
| Curio `active ?? last` 混在同一卡面                            | **仅 active** 在决策列；**last** 在档案 | 是                                       |
| 房间牌印刷页/牌池 9 张/转录                                    | 档案内 details                          | 是                                       |
| 开发行「命令 n · RNG 游标」                                    | 仅档案                                  | 是                                       |
| 探索操作按钮群                                                 | 仍在中央（命令列），未迁底栏            | 全部保留                                 |

### 4. 截图

| 视口      | 基线（UX-00/01）                                                     | UX-02A 后                                                                                |
| --------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 1280×800  | 见 `docs/reviews/ux00-ui-baseline-audit-2026-10-22.md` §2 截图 03–07 | PR 附件 / CI 产物：`docs/screenshots/ux02a-1280-exploration.png`（本地生成后随 PR 上传） |
| 1920×1080 | 同上 §2 截图 03–07 @1080p                                            | `docs/screenshots/ux02a-1920-exploration.png`                                            |

> 截图需在合并前由执行环境用正式探索 fixture 导出；若 PR 未附图为验收阻塞项。

### 5. 质量命令（本机 2026-10-22）

| 命令                                                                                                   | 结果                                                            |
| ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------- |
| `pnpm typecheck`                                                                                       | 通过                                                            |
| `pnpm exec eslint`（UX-02A 触及的 `apps/web` 源文件 + `vitest.config.ts`）                             | 通过                                                            |
| `pnpm lint`（全仓库）                                                                                  | 失败：工作区存在未忽略的 `/.cache/check.cjs`（与本次改动无关）  |
| `pnpm build`                                                                                           | 通过                                                            |
| `pnpm exec vitest run apps/web/src/dungeon-sandbox/expedition/formal-tabletop-scouting-panel.test.tsx` | 2/2 通过                                                        |
| `pnpm test:e2e -- apps/web/e2e/core/formal-exploration.spec.ts`                                        | 通过；生成 `docs/screenshots/ux02a-{1280,1920}-exploration.png` |
| `pnpm test:e2e -- apps/web/e2e/core/formal-battle.spec.ts`                                             | 通过（S3 底栏回归）                                             |

### 6. 未解决问题

- 顶栏资源仍较挤（1280 下任务进度 ellipsis）；UX-02B 迁探索命令后可能缓解
- 档案内事件仍来自当次 `dispatch` 的 `events` 切片，**非**持久战役日志（与 UX-00 A11 一致）
- 房间牌池/怪物池统计仍在档案，未做右栏详情专页
- 「离开地牢」等文案与引擎能力对齐未在本轮逐条改（A10 留 UX-02/05）

### 7. 回滚

Revert 本 PR 单提交即可；无存档/schema 变更。

### 8. UX-02B 拟实施范围（本轮未做）

- 将探索命令列（侦察/路线/骰盘触发/补给托盘等）迁入正式底栏或右侧控制轨，与 `phase-zone-plan` 中 dock/diceTray 对齐
- 1280 下决策列与命令列的单列堆叠可改为「当前决策浮层」以减少纵向争抢
- 与日志/档案的统一「战役时间线」展示（仍不改 engine 事件存储）
