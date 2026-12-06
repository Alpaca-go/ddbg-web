# Cove 出征、战斗与运行时验收汇总（2026-11 至 2026-12）

由 11 份 Cove 运行时、出征隔离与战役集成审阅记录归并而成。

---

<!-- 来源：docs/reviews/cove-boss-ability-runtime-2026-12-02.md -->

## Cove 三 Boss 能力卡运行时收口（2026-12-02）

### 范围与基线

- 分支：`cursor/cove-boss-ability-runtime-54a7`
- 基线：`origin/cove` @ `b523cfaf3421b9c665a7f7ed9cf06258739be1a9`
- 权威：印刷包 Boss Abilities p004–p018；DDBG·规则书 2026-12-01 审阅（未改 `docs/rulings.md`）

### 已接线（印刷审阅 + Kyries 拍板）

| Boss           | 能力                | 运行时要点                                                                                                |
| -------------- | ------------------- | --------------------------------------------------------------------------------------------------------- |
| Shambler I–III | Thick Darkness      | 进探索 Torch：I −1、II −2、III −3（数据 + `dungeonTorchDropOnDungeonEntry`）                              |
| Shambler       | 战斗/村庄           | 开战火把 0、触手上限 2、Unfortunate/Dreamlight/Dark Sun（既有）；祭坛 **hold**                            |
| Siren I–III    | Song of Desire      | 每轮 Siren **首次行动前**，英雄按姿态序向红星 **H** 移 1；**无 charm**；事件保留在 `prepareMonsterAction` |
| Siren          | 召唤                | Devour / Pressure Crash：**规则书 p.31** 首空 Stance Slot + `monsterStanceAreas` 落点                     |
| Siren          | Songs in the Dark   | I scout −1；**II 空白面可选重掷 1 次**（玩家选择，非自动）；III scout −2                                  |
| Siren          | Luring Tunes        | I 首日随机 1 英雄；II 首日全体；III 前两日全体；封锁建筑不访问                                            |
| Drowned Crew   | All Hands On Deck   | 无 Anchorman 时按 **p.31** 召唤同级 Anchorman，代替本回合技能                                             |
| Drowned Crew   | Mutiny              | 目标最远、距离 2；对目标 **debuff 4t**（数据已录入，Kyries 拍板）                                         |
| Drowned Crew   | Anchorman Heave To! | 目标最远、距离 3；stun/debuff/Pull 如上；**自疗 I/II/III = 9/14/19**（Kyries 已拍板，数据）               |
| Drowned Crew   | Merry Shanties      | 开战 Unholy/Eldritch 怪物 Buff 2t                                                                         |
| Drowned Crew   | Haunted Shanties    | 生成后 Unholy/Eldritch 中 Life 最高者 **guard 3t**（Kyries 拍板）                                         |
| Drowned Crew   | Eldritch Shanties   | 生成 Unholy/Eldritch **protection 2t**（**仅** `playMonsterSkill` 路径叠一次，不重复）                    |
| Drowned Crew   | Repay 系列          | 建筑服务费 +1/+2/+3 金                                                                                    |

### 保持 hold（未自行闭合）

- **板块几何**：`monsterStanceAreas` / 房间落点像素未核实（#845），不接未签名几何
- Shambler 祭坛：几何 / 花费 1 探索行动（#845 `geometryVerified`）
- Mutiny / Heave To! **图标**与卡面像素对齐：待印复核（数值已拍板，不写未核实几何）
- Siren 完整 AI、非 Devour·Pressure 召唤：**未改**
- 英雄 II/III 战斗技能、正式村庄入口、#874 威胁池：**未改**
- `geometryVerified` / `usable` / `runtimeReady`：**未翻**

### 验证

```bash
pnpm typecheck
pnpm --filter @ddbg/engine exec vitest run packages/engine/tests/cove/bosses
```

（本 PR 草稿：**先不合入** `cove`。）

---

<!-- 来源：docs/reviews/cove-boss-threat-runtime-2026-12-01.md -->

## Cove Boss 迫近威胁池与 Face the Threat 运行时（2026-12-01）

### 本刀已接

| 区域            | 内容                                                                                                                |
| --------------- | ------------------------------------------------------------------------------------------------------------------- |
| 威胁池          | 已选地点、该战役等级 Boss 描述卡洗入**同一堆**抽迫近威胁；Cove II/III 不绑 `wealdHigherBosses`                      |
| 命令            | `defeatedCoveBossIdentities`；升幕 `useLocationThreatPoolOnActAdvance`（对齐 #878 池语义，未合并该 PR）             |
| R-273           | `bossScriptLocation` 识别 `boss:cove:`；`bossExpeditionRegion: cove`；地牢过滤与 Weald 对称                         |
| Face the Threat | I/II/III 出征门已齐（脚本注册 + Cove 包）；沙盒勾选 Cove 启用 `locationBosses`                                      |
| 击败记录        | `recordLocationBossDefeatsOnThreatCleared`（遗迹／Weald／Cove 分轨）；`finishDungeonBattle` 通用路径                |
| Shambler 村庄   | 既有 `shambler-hamlet-runtime` 随 `activeBossThreatScriptId` 生产挂接（Unfortunate Events / Dreamlight / Dark Sun） |
| Stygian +1 Crit | `stygian-boss-crit.ts` 已含 Cove 大型战斗卡，本刀未改数值                                                           |

### 故意未接 / 停点

#### Shambler

- 祭坛：`useShamblersAltar` 仍依赖 #845 几何核准；不改 `geometryVerified` / `usable`
- 其余按 [shambler-combat-review-2026-11-30.md](./cove-shambler-combat-review-2026-11-30.md) 已落地项，无新增口头收口

#### Siren（不要口头收口）

| 项                                  | 状态                                                |
| ----------------------------------- | --------------------------------------------------- |
| I 级威胁池／出征门／R-036           | 已接                                                |
| 魅惑 Song of Desire、部分高等级被动 | 审阅稿仍 hold；`unverified` 能力不宣称收口          |
| Devour / Pressure Crash 召唤        | 脚本声明在树内；印刷逐卡审阅未完成前不扩 новых 数值 |

#### Drowned Crew（不要口头收口）

| 项                           | 状态                                                                                    |
| ---------------------------- | --------------------------------------------------------------------------------------- |
| I 级威胁池／出征门／R-036    | 已接                                                                                    |
| 高等级锚工／技能骰表未核条目 | 保持 [drowned-crew-combat-review](./cove-drowned-crew-combat-review-2026-11-30.md) 停点 |
| 村庄封锁类被动               | 仅接描述卡与已注册脚本条目，不发明卡牌外效果                                            |

### 范围外（本刀不做）

- Cove **村庄普通任务抽选**（#878）、Cove II/III 任务堆（#868）——Face the Threat **出征解析**本刀已齐，整链自然战役仍待村庄入口合入
- Warrens、`origin/main` 合入、R-274 改 `docs/rulings.md`、Stygian Cove（#867）、Uca Major 入池

### 验证

- `pnpm typecheck`
- `packages/engine/tests/cove/bosses/threat-pool.test.ts`
- `packages/engine/tests/weald/bosses/threat-pool.test.ts`（回归核心＋Weald）

---

<!-- 来源：docs/reviews/cove-campaign-discard-2026-12-01.md -->

## Cove 战役 I→II 任务弃置审阅

状态：**2026-12-01 独立刀**（基线 `origin/cove`，不对齐 main、不叠 #867–#870）。

### 缺口与修复

`advanceCampaignLevel`（`hamlet-campaign.ts`）在 I→II 沙盒预览时，已通过 `remainingWealdQuestIdsForCampaignDiscard` 将未弃置的 Weald I 级任务并入 `discardedQuests`；勾选 Cove 包时村庄多地分堆已可抽 Cove I 级（`hamlet-location-quest-draw.ts`），但升幕预览未对等弃置 Cove I 级，导致 p001–p005 可能仍留在可抽池。

本刀新增 `remainingCoveQuestIdsForCampaignDiscard`（与 Weald 同形：经 `questIdsForLocationDeck("cove", …)` 过滤已弃置），并在 `advanceCampaignLevel` 的 Weald 循环之后调用。未选 `cove` 包时 `questIdsForLocationDeck` 返回空数组，行为与改前一致。

### 范围边界

| 做                                                                                | 不做                                                               |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| I 级 Cove 五张（`SANDBOX_COVE_EMBARK_QUEST_IDS`）在勾选 Cove 包时随 I→II 并入弃置 | II/III Cove 任务、Boss 威胁池、正式升幕、Stygian、geometryVerified |
| 测试置于 `packages/engine/tests/cove/hamlet-campaign-discard.test.ts`             | 改 `hamlet.spec.ts`、Weald 源文件、全仓 Prettier                   |

### 行为表

| `contentPacks`            | I→II 后 `discardedQuests` 含 Cove I |
| ------------------------- | ----------------------------------- |
| `core`                    | 否                                  |
| `core` + `cove`           | 是（p001–p005）                     |
| `core` + `weald`          | 否（Weald 仍按原逻辑）              |
| `core` + `weald` + `cove` | 是（Weald + Cove I 均弃置）         |

### 验证

```bash
pnpm exec vitest run packages/engine/tests/cove/hamlet-campaign-discard.test.ts
pnpm exec tsc -p packages/data --noEmit
```

报告须记录上述命令退出码；`packages/engine` 的 tsc 若仅报基线 `mechanics.test.ts` 既有问题，标注与本刀无关。

---

<!-- 来源：docs/reviews/cove-curio-runtime-2026-12-01.md -->

## Cove 奇物运行时（已核准效果接线）

日期：2026-12-01  
分支：`cursor/cove-curio-runtime-6793`（基线 `origin/cove` @ `b523cfaf3421b9c665a7f7ed9cf06258739be1a9`）

### 范围

- **运行时（R-069、R-220、Q-60）**：Cove 卡只要仍有 `effect: null` 行，**整卡不结算**（含停点前的 `stress +1` 与行末 `rollProvision`）；不弃牌，保留抽前 Torch 决定；未知行不当空白或装饰。
- **数据目录**：`curio.json` 中 12 行已写入词典确认效果、52 行 `effect: null`；行上 `reason` 里的「Q-186」仅为**数据停点标签**，不是 `docs/rulings.md` 裁定编号。
- **`dungeonCurioCatalogValid`**：Cove 出征须勾选 `cove` 包且牌堆为 8 通用 + 16 当地。

未改：`curio.json` 数据、牌堆构建、Boss/PvP/英雄、hash 落盘。

### 16 张逐卡（目录 vs 运行时）

| 卡 ID             | 目录已核准行（数据）            | 当前运行时     |
| ----------------- | ------------------------------- | -------------- |
| `curio:cove:p001` | 行 1 stress                     | 整卡 Q-60 停点 |
| `curio:cove:p002` | 行 4 rollProvision              | 整卡 Q-60 停点 |
| `curio:cove:p003` | 行 1 stress                     | 整卡 Q-60 停点 |
| `curio:cove:p004` | 行 1 stress                     | 整卡 Q-60 停点 |
| `curio:cove:p005` | 行 1 stress                     | 整卡 Q-60 停点 |
| `curio:cove:p006` | （无）                          | 整卡 Q-60 停点 |
| `curio:cove:p007` | （无）                          | 整卡 Q-60 停点 |
| `curio:cove:p008` | （无）                          | 整卡 Q-60 停点 |
| `curio:cove:p009` | 行 1 stress                     | 整卡 Q-60 停点 |
| `curio:cove:p010` | 行 1 stress                     | 整卡 Q-60 停点 |
| `curio:cove:p011` | 行 1 stress、行 4 rollProvision | 整卡 Q-60 停点 |
| `curio:cove:p012` | 行 4 rollProvision              | 整卡 Q-60 停点 |
| `curio:cove:p013` | （无）                          | 整卡 Q-60 停点 |
| `curio:cove:p014` | （无）                          | 整卡 Q-60 停点 |
| `curio:cove:p015` | 行 1 stress、行 4 rollProvision | 整卡 Q-60 停点 |
| `curio:cove:p016` | （无）                          | 整卡 Q-60 停点 |

**目录**：12 行非空效果（`12438e9a49` / `ae45f5bcb3`），52 行 `effect: null`。  
**运行时**：16 张均因存在未核准行而整卡停点；Kyries 逐卡核准**全部四行**后方可按行序整卡结算。

### 验证

| 命令                                                                                                                                                                                                | 退出码                                                                                                           |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `pnpm exec vitest run packages/engine/tests/cove/cove-curio-runtime.test.ts packages/engine/tests/shared/dungeon/dungeon-curio-catalog.test.ts packages/data/tests/cove/curios/curio.build.test.ts` | 0                                                                                                                |
| `pnpm exec tsc -p packages/data --noEmit`                                                                                                                                                           | 0                                                                                                                |
| `pnpm exec tsc -p packages/engine --noEmit`                                                                                                                                                         | 2（基线既有：`packages/engine/tests/cove/mechanics.test.ts` 中 `coveMechanics: undefined` 类型错误，与本刀无关） |

---

<!-- 来源：docs/reviews/cove-i-embark-pack-isolation-2026-11-30.md -->

## Cove I 级任务出征与内容包隔离审阅

状态：**2026-11-30 出征接线刀**（叠 #832 目录头 `9ae8c5a5`）。仅 I 级五张普通任务接入现有出征与包隔离；未合入怪物战斗（#828）、板块（#845）、II/III（#834）等栈。

依据：Cove 规则书 E1（各地点独立任务堆、抽 2 选 1）；沿用 Weald 已落地的 `hamlet-location-quest-draw`／`questsForCampaignLevel` 闸门／`sandboxEmbarkQuestsForPacks`（R-272 正式生产路径）。

### 启用／关闭 Cove 包时的行为

| 场景                      | 村庄 I 级 `questsForCampaignLevel` / `questsForContentPacks` | 沙盒出征列表 `sandboxEmbarkQuestsForPacks` | 村庄回村再出征 `offerNextQuest`                                         |
| ------------------------- | ------------------------------------------------------------ | ------------------------------------------ | ----------------------------------------------------------------------- |
| 仅 `core`                 | 不含 `quest:cove:p001–p005`                                  | 不含 Cove 五张                             | 单池混洗（与改前一致），不含 Cove                                       |
| `core` + `cove`           | **仍不含** Cove（与 Weald 相同：扩展地点不进混合战役池）     | **追加** p001–p005                         | 启用多地分堆：遗迹堆 + Cove 堆；可选「Cove 抽 2」「遗迹与 Cove 各 1」等 |
| `core` + `weald` + `cove` | 仍不含扩展地点                                               | 追加 Weald 与 Cove I 级                    | 三地分堆；保留原「遗迹与 Weald 各 1」ID，新增 Cove 及跨地点拆堆选项     |

`expeditionLocationEmbarkBlockReason` 对 `expeditionRegion: cove` 默认拒绝；勾选 Cove 包且任务在 `SANDBOX_COVE_EMBARK_QUEST_IDS` 时由 `formalCoveProductionEmbarkAllowed`／`sandboxExpeditionEmbarkBlockReason` 放行（与 Weald p001–p005 同模式）。

### 沿用管线（未重写）

- **数据**：`basicQuests` 登记五张；印刷面来自 `normalized/extension/cove/quest_cards.json`；`distribution.counts` 仍为目录刀已裁定 hash（未发明底栏新 kind）。
- **包**：`cardContentPack` → `cove`；`questsForCampaignLevel` 排除 `expeditionRegion === "cove"`。
- **村庄抽牌**：`packages/engine/src/shared/hamlet/hamlet-location-quest-draw.ts` 扩展 `cove` 堆与抽法选项；`hamlet-embark.ts` 汇总遗迹／Weald／Cove 剩余。
- **沙盒 UI**：`sandboxEmbarkQuestsForPacks`（`apps/web/src/dungeon-sandbox/quest-setup/dungeon-quest.tsx`）。
- **QuestMap**：`questMapLayoutMatchesExpedition` 对 Cove 与 Weald 相同（八槽核心 QuestMap，R-250 类比）。

### 2026-11-30 开图接线刀（整合分支追加）

- **地点牌堆**：`rebuildLocationQuestDecks` / `nextExpeditionLocationDecks` 接入 Cove I 级（#828 怪物 31+17、24 奇物、9 普通房）；`createCoreDungeonQuest` 沙盒路径与 Weald 同模式。
- **房间目录**：`expedition-room-catalog` 增 `cove`；出征牌堆用 `coveExpeditionRoomPool`（01–09），`COVE_APPROVED_ROOM_CARDS`。
- **底栏 token**：按 Kyries 2026-11-29 裁定（`docs/handoffs/cove-icon-decisions-confirmed-2026-11-29.json`）展开 `COVE_QUEST_TOKEN_HASH`，重写 `quest_cards.json`。
  - **可开图（8 枚）**：`quest:cove:p003`（Kyries 2026-11-30：底栏 `04e53fa5cc` + `{decor@1093} 3` → empty×3）、`quest:cove:p005` 沙盒已过 QuestMap + `awaitingProvisions`。
  - **仍拒出征（&lt;8）**：p001（`584507e207` 重叠误检）、p002/p004（`be78e95113` lair 待 player_aid 模板）。
- **未做**：Cove 普通怪战斗（Q-186）、SPECIAL 运行时、II/III、Stygian。零容量运行时见 `cove-zero-capacity-runtime-2026-11-30.md`。

### 此前未做（#863 刀尾项，本刀已闭合部分）

- ~~Cove 怪物牌堆、奇物地点池、`nextExpeditionLocationDecks`／`rebuildLocationQuestDecks` 的 Cove 分支~~ → **已接**（依赖 #828 数据，整合分支内）。
- ~~Cove 房间出征切换~~ → **已接** `expedition-room-catalog` / 沙盒房间目录。
- ~~底栏未满 8 导致地图校验拒绝~~ → **部分闭合**（p003/p005 可开图；p001/p002/p004 仍待 lair / 误检 hash）。
- 任务 SPECIAL 运行时、setAside、Uca Major、腐蚀击杀惩罚、II/III、Boss、Stygian、板块几何终核（tile 05 等）、词典 additions、PvP、英雄包逻辑。
- 未改 `print-icon-additions` 或裁定待确认 hash（见 #832 审阅稿）。

### 验证

- `pnpm typecheck`、`pnpm lint`
- Vitest：`packages/engine/tests/cove/basic-quests.test.ts`、`hamlet-cove-location-draw.test.ts`；`packages/data/tests/cove/quests/quest-cards.build.test.ts`；既有 `hamlet-weald-location-draw.test.ts`、`content-packs.test.ts`（Weald 路径不变）

---

<!-- 来源：docs/reviews/cove-ii-iii-embark-2026-12-01.md -->

## Cove II/III 任务出征与包隔离审阅

状态：**2026-12-02 任务堆收口**（PR #868）。十张 II/III 已登记 `basicQuests`／`FORMAL_COVE_HIGHER_TASK_QUEST_IDS`；村庄 II/III 分堆抽选、`formalCoveProductionEmbarkAllowed`、底栏满 8 的五张可正式出征；I→II 预览同步弃置 Cove I 级堆。

依据：简报 `cove-ii-iii-embark-brief`；印刷 `DD_EN_COVE_CARDS_70_120_quests_FRONT.pdf`；Kyries 2026-11-29 底栏裁定（`docs/handoffs/cove-icon-decisions-confirmed-2026-11-29.json`）。

### 包隔离（沿用 I 级 #863）

- 未选 `cove` 包：`FORMAL_COVE_HIGHER_TASK_QUEST_IDS` 不进 `sandboxEmbarkQuestsForPacks`；`formalCoveProductionEmbarkAllowed` 为假。
- 选了 `cove`：十张列入沙盒出征列表；`questsForCampaignLevel` / `questsForContentPacks` 仍排除 Cove（与 Weald 相同，不进混合战役池）。
- 村庄多地分堆：`questIdsForLocationDeck("cove", 2|3, …)` 分别为 p006–p010、p011–p015。

### 底栏 token 与开图

| 任务                         | 底栏合计 | 可开图 | 说明                                         |
| ---------------------------- | -------- | ------ | -------------------------------------------- |
| p008、p009、p013、p014、p015 | 8        | 是     | 已裁定 hash 展开至 `quest_cards_higher.json` |
| p006、p007、p010、p011、p012 | &lt;8    | 否     | 含待确认 `be78e95113`（lair），未写入 counts |
| p010                         | 7        | 否     | 同上                                         |

**故意未写入**：`be78e95113`、`584507e207`。未翻 `geometryVerified`、未接 SPECIAL 运行时、Cove II/III 仍用 I 级怪物牌堆与九张核准房间。

### 验证

- `pnpm typecheck`
- Vitest：`packages/engine/tests/cove/cove-ii-iii-embark-map.test.ts`、`cove-i-embark-map.test.ts`（回归）、`basic-quests.test.ts`、`hamlet-cove-location-draw.test.ts`、`packages/data/tests/cove/quests/quest-cards-higher.build.test.ts`

### 未做

Stygian 正式入口（R-274）、Boss 运行时、战役周 hook、Warrens/英雄/PvP、hash 字面量进 TS 源、#867 栈。

---

<!-- 来源：docs/reviews/cove-ii-iii-monster-deck-2026-12-01.md -->

## Cove II／III 地点怪物牌堆接线审阅

**日期**：2026-12-01  
**分支**：`cursor/cove-ii-iii-monster-deck-1438`  
**基线**：`origin/cove` @ `b523cfaf3421b9c665a7f7ed9cf06258739be1a9`

### 本刀做了什么

- **数据层**：`buildCoveHigherMonsterInstances` / `buildCoveHigherLocationDecks`（`packages/data/src/cove/monsters/monster-pool.ts`、`location-decks.ts`）从已提交的 `monster_medium_higher.json` / `monster_large_higher.json` 登记 II／III 当地实体 + 同级通用怪物实例；包未选 `cove` 时拒绝。
- **引擎层**：`rebuildLocationQuestDecks(sources, "cove", 2|3, packs)` 与 Weald 高等级同构（`coveSourceVersion: higher-v1`、`coveMonsterLevel`）；出征战斗目录占位 `buildCoveHigherEmbarkMonsterCatalog`；怪物池 `createCoveHigherMonsterPoolState`。
- **I 级回归**：`buildCoveLevelOneLocationDecks` 与既有 Cove I `rebuildLocationQuestDecks` 行为不变。

### 每级牌堆构成（张数与来源）

| 等级 | 通用怪物实例                                  | 当地怪物实体                                                                             | 奇物                   | 房间     |
| ---- | --------------------------------------------- | ---------------------------------------------------------------------------------------- | ---------------------- | -------- |
| I    | 31（core `monster_pool.json` level=1 common） | 17（`monster_medium.json` p001–p017）                                                    | 24（core 8 + cove 16） | 9 普通房 |
| II   | 7（Ghoul×1 + Gargoyle×3 + Rattler×3）         | 2：`monster-deck:cove:p018`→`monster_large:cove:p001`、`p019`→`p002`（Uca Major 参考卡） | 同 I                   | 同 I     |
| III  | 7（Brigand Raider×3 + Hunter×3 + Adder×1）    | 3：`monster-deck:cove:p020–p022` → `monster_medium:cove:p020`（Squiffy Ghast，Back）     | 同 I                   | 同 I     |

全部当地实体 `combatReady: false`（Q-186 未开放战斗运行时）。

### 故意未做

- 不合入 `origin/cove` / `origin/main`；不接 #868 任务登记与 QuestMap 开图；不改动 Stygian／dungeon-battle 选板（#867）。
- Boss、召唤物、SPECIAL 运行时、`geometryVerified`、战役周 hook、Q-186 Curio 战斗效果。
- 不把 `combatReady` 改为 true；不写 hash `be78e95113` / `584507e207`。

### 待确认项

- **Q-186 延展**：Uca Major 任务文案语义（审阅稿 [cove-monsters-ii-iii-review-2026-11-28.md](./cove-monsters-ii-iii-review-2026-11-28.md)）仍待 Kyries；本刀仅按非 Boss 普通大型接牌堆。
- II 级两张 Uca Major **大型战斗卡**与 medium p18–p19 参考的 token 色对应关系按 copy_variants 页序固定映射 p001/p002，若印刷裁定另有配对需更正映射。

### 验证

```bash
pnpm exec vitest run packages/data/tests/cove/location-decks.test.ts packages/data/tests/cove/monsters/higher-monster-pool.test.ts packages/data/tests/cove/monsters/monster-pool.test.ts packages/engine/tests/cove/cove-higher-location-decks.test.ts packages/engine/tests/cove/cove-i-embark-map.test.ts packages/engine/tests/shared/core/content-packs.test.ts
pnpm exec tsc -p packages/data
pnpm exec tsc -p packages/engine
```

---

<!-- 来源：docs/reviews/cove-special-setaside-runtime-2026-12-01.md -->

## Cove SPECIAL / setAside 运行时接线审阅（2026-12-01）

基线：`origin/cove` @ `b523cfaf3421b9c665a7f7ed9cf06258739be1a9`。草稿 **PR #872**（`cursor/cove-special-setaside-runtime-918e`），**先不合入**。

### 本轮收口（consume + blight brief）

| 项                   | 裁定 / 行为                                                                                                                                                                                                                              |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **p009 / p013 旁置** | Kyries + DDBG·开发代批（核心 R25）：房间 2/5/6/8 旁置；遭遇结束（胜利、第四轮撤退、按逃跑处理的全灭）即 `coveConsumeSetAsideAfterEncounter` 离开抽取池；**不**因逃跑肃清房间或动代币；再进未清理格从剩余池抽；回村四张放回并清空 secured |
| **p001/p005/p014**   | 不进 `coveSecuredRoomCardIds`（无 `coveConsumeSetAsideAfterObjective`）；同张可再抽；未另开回池状态机                                                                                                                                    |
| **Unclean Waters**   | 印刷：按**击杀次数**；一技双杀各算一次，堆叠不合并；仅击杀者；hash 分键；同一 casualty 实体 id 重复列入 casualty 列表不按二次击杀计                                                                                                      |
| 数据                 | `coveConsumeSetAsideAfterObjective` on p009/p013；`COVE_CONSUME_SET_ASIDE_ON_CLEAR_IDS`                                                                                                                                                  |

### 上一轮收口（runtime brief 四项）

| 项               | 行为                                               |
| ---------------- | -------------------------------------------------- |
| p015 回村        | 污染饰品结束后 `convertResolve`                    |
| p009 / p013 抽怪 | 仅 Cove 牌堆 + p013 Squiffy                        |
| p003 / p008 容量 | 四格容量补满；p008 再抽 1                          |
| Unclean          | `recordEncounterSkill` 接线（击杀者、分键 blight） |

### 印刷收口（同 PR）

p005 净化不花行动；p015 暂不处理；p014 可重复搜寻 + R-047 金币。

### 行动结算（p001 / p005 / p014 / p015）

`cove-quest-area-markers.ts` + 引擎 `read*Action` / 命令（web UI 仍 hold）。

### 仍 hold

- p010/p011 负面奇物整卡结算（Q-60）
- **p001/p005 `coveReturnSetAsideAfterObjective` 遭遇后回池**：元数据已有，引擎专用路径未另开（现行为：未消耗 secured，同张可再抽；与 p009 区分靠 `coveConsumeSetAsideAfterObjective`）
- 未签字 hash；`geometryVerified`；Boss/Stygian；web `read*Action`
- `packages/engine/tests/cove/mechanics.test.ts` 基线类型；全仓 Prettier 片状失败

### 测试

```bash
pnpm exec vitest run packages/engine/tests/cove/quests/
```

（27 例，含 `cove-deep-ones-set-aside`、`cove-unclean-waters` 双杀腐蚀）

### 规则依据

The Deep Ones 印刷 Objective Rooms 2/5/6/8；Unclean Waters「When a Hero kills a Cove Monster」；Kyries / 规则书 2026-12-01。

---

<!-- 来源：docs/reviews/cove-stygian-runtime-2026-12-01.md -->

## Cove Stygian 房间运行时接线（2026-12-01）

状态：**九张普通房 01–09 基线 + Stygian 替换效果**已接入数据与战斗运行时；**Cove I 级正式 Stygian 出征入口**已按 Kyries 2026-12-01 23:19 接线（不写 `docs/rulings.md` R-274；R-274 落盘仍待 Kyries）。II/III 正式出征（Stygian **#882**；Standard/Radiant 与开图 **#868**）**不在本 PR**。

### 01–09 效果核对（续刀前）

- 08 Push：等距合法邻接 **种子随机**；满员/无邻接截断、姿态轨照常（R-020/R-021）。
- 09 Echo：**任意来源**治疗/增益镜像 + Stygian +1 压力（镜像后结算）。
- 本续刀**未改**效果实现；`packages/engine/tests/cove/rooms/` 回归通过即视为与已拍板口径一致。

### 本刀已接

| 项目           | 说明                                                                                                                                                                                                                                               |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 数据           | `room-effect-catalog.ts` / `stygian_rooms.json`：01–09 `runtimeReady: true`                                                                                                                                                                        |
| 区域           | `applyCoveRoomEffectToAreas` + `applyCoveBattleSetup`（`coveMechanics` overlay）                                                                                                                                                                   |
| 01–09 效果     | 见上；Stygian 差值经 `readActiveCoveStygianRoom`                                                                                                                                                                                                   |
| 08 Push        | `resolveShuffle` + `battle.rngCursor` 随机落点（Kyries 2026-12-01 拍板）                                                                                                                                                                           |
| dungeon-battle | `selectCoveRoomTile` → `applyCoveBattleSetup`；**`geometryVerified` 闸门未翻**                                                                                                                                                                     |
| **正式入口**   | `formalCoveStygianProductionEmbarkAllowed`（I 级 `quest:cove:p001`–`p005`）；`createCampaignQuest` / `sandboxExpeditionEmbarkBlockReason` / 村庄任务抽选与 Weald 同形态；牌堆仍用标准 `room:cove:01–09`，运行时替换 Stygian；Boss 10–12 **不**替换 |
| 测试           | `stygian-formal-entry.test.ts`、`room-effects.test.ts`、`dungeon-battle-setup.test.ts` 等                                                                                                                                                          |

### 待确认 / 故意未接

| 项                   | 说明                                                                                                       |
| -------------------- | ---------------------------------------------------------------------------------------------------------- |
| **II/III Cove 出征** | Stygian 闸门见草稿 **#882**；Standard/Radiant、任务登记与 hamlet 开图见 **#868**                           |
| **R-274 落盘**       | 规则书条文更新仍等 Kyries；审阅稿仅记工程授权时间                                                          |
| 生产数据             | 不翻 `usable` / `geometryVerified` / `runtimeReady`；`coveMechanics` 仍受 `coveBattleCreationEnabled` 约束 |
| 其他                 | Boss 迫近威胁池独立 PR；英雄/PvP；合入 `origin/cove`                                                       |

### 验证

```bash
pnpm typecheck
pnpm exec vitest run packages/engine/tests/cove/stygian-formal-entry.test.ts packages/engine/tests/cove/ packages/engine/tests/weald/rooms/stygian-room-effects.test.ts packages/engine/tests/weald/stygian-formal-entry.test.ts
```

---

<!-- 来源：docs/reviews/cove-village-entrance-2026-12-02.md -->

## Cove 正式村庄入口（草稿）

**状态**：草稿 PR，**先不合入**；**未修改** `docs/rulings.md`；运行时能力按补充规则接线，**不落盘**正式 R- 编号。

**基线**：`origin/cove` @ `b523cfaf3421b9c665a7f7ed9cf06258739be1a9`。

### 做了什么

1. **开局地点 Boss 池**：已选地点、该战役等级 Boss 描述卡洗入**同一堆**再抽迫近威胁；勾选 **Cove** 时纳入 **Siren / Shambler / Drowned Crew**（**Uca Major 不计入 Boss**）。沙盒 UI 文案与 **#874**（`2d81950a`）对齐。未选 Cove 时池与行为与改前一致。
   - **II／III**：仅核心+Cove 时不要求 `wealdHigherBosses`；升幕 `drawImminentThreatAfterActAdvance` 与 `locationThreatPool` 按 `contentPacks` 判断。Weald II／III 仍须 `wealdHigherBosses`。
2. **村庄任务抽选**：沿用核心＋Weald 的按地点独立堆、先选抽法再洗牌的流程；Cove I 级堆为 `quest:cove:p001`–`p005`（仅 `SANDBOX_COVE_EMBARK_QUEST_IDS` 已注册项）。
3. **I→II 预览弃置**：已选 Cove 时，`advanceCampaignLevel` 沙盒预览将剩余 Cove I 级普通任务记入 `discardedQuests`（与 Weald I 级同类）。
4. **出征 UI**：`ExpeditionStartActions` 在勾选 Cove 或 Weald 时启用 `locationBosses`；Weald 专属生产标记仅在勾选 Weald 时附带。
5. **引擎测试**：`cove-village-entrance.test.ts`、`hamlet-cove-location-draw.test.ts`、`threat-pool` 扩展用例。

### 没做什么

- 未改 `docs/rulings.md`、未新增正式裁定编号。
- Cove **II／III 普通任务堆**与出征图（依赖未合并草稿 **#868** 等）：`questIdsForLocationDeck("cove", 2|3)` 仍返回空，审阅时按「缺注册不入堆」处理。
- Cove 迫近威胁 **Face the Threat 脚本、升幕 II／III 抽威胁**（`wealdHigherBosses` 路径外）仍 hold；抽到 Cove 描述卡可保留未注册停点。
- Warrens、Stygian Cove 入口（**#867**）、威胁池运行时叠 **#874**、升幕全面改写 **#871** 均未 cherry-pick。
- geometryVerified / usable / runtimeReady、奇物、像素几何未动。

### 依赖未合并草稿

| 草稿 | 内容                          | 本刀关系                                     |
| ---- | ----------------------------- | -------------------------------------------- |
| #868 | Cove II／III 出征图与任务注册 | I 级已可走；高等级任务堆待注册               |
| #874 | 威胁池运行时                  | 仅开局「池里有谁」                           |
| #871 | 升幕                          | 仅复用 tip 上 Weald 同类 I 级弃置规则补 Cove |
| #867 | Stygian                       | 未改                                         |

### 验收（自测）

- `pnpm typecheck`：通过（含修正 tip 上 `mechanics.test.ts` 一处 `as unknown as GameState` 基线类型问题）。
- 本刀相关用例（38 项）全绿：`cove-village-entrance`、`hamlet-cove-location-draw`、`threat-pool`、`hamlet-weald-location-draw`、`content-packs`、`expedition-start-actions`。
- 全仓 `pnpm test`：tip 基线仍有部分失败（如 `threat-passive-runtime` Siren、`monsters.build` 逐字节基线等），**非本刀引入**；合入前须单独扫尾。

**先不合入；未改 `docs/rulings.md`。**

---

<!-- 来源：docs/reviews/cove-zero-capacity-runtime-2026-11-30.md -->

## Cove 零容量区域运行时（2026-11-30）

状态：**整合分支刀 3**（叠在 `cove/integration-2026-11-30`；草稿 PR #864）。

### 规则依据

Cove 规则书 `DD_EN_COVE_RULES` Note（与 Weald 同段）：

> There are some Areas with zero capacity. Heroes and Monsters can move through them, but they cannot end their turn there.

本项目不套 Weald 内部编号 W-03；Cove 拒绝文案引用「Cove 规则书 Note」。

### 挂钩

| 模块                                                      | 职责                                                                                        |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `packages/engine/src/cove/mechanics.ts`                   | `coveRoomTileBattleAreas`、`coveMechanicsActive`、`rejectIfCoveZeroCapacityEndTurn`         |
| `packages/engine/src/cove/battle/dungeon-battle-setup.ts` | `applyCoveBattleSetup` / `coveBattleCreationEnabled`（出征 region=cove 且板块已核实时启用） |
| `packages/engine/src/cove/rooms/room-tile-catalog.ts`     | 读取 `room_tile_geometry.json`；导出 `COVE_GEOMETRY_VERIFIED_TILES`                         |
| `packages/engine/src/shared/dungeon/encounter.ts`         | `finishTurn` 在 Weald 检查之后接 Cove                                                       |
| `packages/engine/src/shared/battle/battle.ts`             | `BattleSetup` / `BattleState` 增加 `coveMechanics`                                          |
| `packages/engine/src/weald/monsters/monster-summon.ts`    | 召唤落点：Cove 机制启用时同样禁止零容量区                                                   |

Weald 代码与行为未改（除共享「零容量区禁止召唤落点」多判 `coveMechanicsActive`）。

### 生产数据约束（未改 normalized）

- **tile 05**（Twin Idols）：目录已有 `zeroCapacityAreas: ["A","D"]`，但 `geometryVerified` 仍为 **false** → `coveRoomTileBattleAreas` 抛错，**不得**在生产出征路径启用。
- **tile 11**（Shambler's Room）：**唯一** `geometryVerified=true`；`zeroCapacityAreas=[]` → 投影无 `zeroCapacity` 标记（章鱼／珊布勒在 G 内，不单列零容量）。
- 未改任何板块的 `geometryVerified` / `usable` / `runtimeReady`；未发明新区块或邻接。

### 包隔离

- `coveMechanics` + `contentPacks` 含 `cove` 才拒绝零容量结束回合。
- 与 Weald `wealdMechanics` 独立；混搭时各看各旗标，互不污染。

### 测试

- `packages/engine/tests/cove/mechanics.test.ts`：夹具已核实板块（非生产 tile 05）、tile 11 无零容量、英雄穿行／结束回合、怪物 `finishMonsterTurn`、包隔离、tile 05 未核拒投影。
- 回归：`packages/engine/tests/weald/mechanics.test.ts`、`packages/engine/tests/cove/cove-i-embark-map.test.ts`。

### 待确认

- **tile 05 几何终核**：Kyries 对照 PDF 核准后，方可 `geometryVerified=true` 并进入出征战斗投影；本刀不代行。
- **Cove 普通房战斗全流程**：`dungeon-battle` 尚未接 Cove 房间牌选板；零容量 setup 函数已备，等房间接线刀调用。
