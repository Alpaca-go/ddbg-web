# 核心盒 Boss 页面与生产入口审阅汇总（2026-11）

由 Phase 5 的 10 份 Boss 页面/生产入口审阅记录归并而成。

---

<!-- 来源：docs/phases/phase5/phase5-collector-i-page-entry-review-2026-11-04.md -->

## Collector I 正式目录待核对

Q-154 已确认，裁定见 R-176。Collector I 的真实部署见 R-175，战后交接见 #576。三个 I 级 Collected 已在网页目录中，本次补齐 `monster_medium:p092` 的 Speed 和姿态选招表。

目视核对本地印刷缓存 COREBOX `monsters_medium_FRONT.pdf` 第 92 页。按核心规则 R24 已确认的 Speed 栏位置，头部右侧有两个蓝框靴印，提案为 Speed 2。底部四种姿态共用右侧骰点表。

| 姿态                   | d10 1–5                   | d10 6–10             |
| ---------------------- | ------------------------- | -------------------- |
| 进攻、防御、远程、辅助 | Show Collection（slot 1） | Life Steal（slot 2） |

按核心 R39 与规格书 §14.5，场上没有 Collected 时仍由既有 Collect All 接管行动。

正式战斗目录现包含 Collector I。I 级 Face the Threat 的 Collector 专属目标房显示部署按钮。加入前的固定目录用于严格旧档回放。宝箱奖励仍待裁定。

---

<!-- 来源：docs/phases/phase5/phase5-fanatic-i-page-entry-review-2026-11-04.md -->

## Fanatic I 正式目录待核对

Kyries 已确认，裁定见 R-179。Fanatic I 的真实部署见 **R-178**（[#583](https://github.com/Alpaca-go/ddbg-web/pull/583)），战后交接同 #583。Pyre `monster_large:p011` 已在 Boss 目录（开战布置，非 Fanatic 本体选招表）。本次将 `monster_large:p008` 接入网页 `bossMonsters` 正式目录，并补齐 `preFanaticTaskSources` 旧档迁移。

目视核对本地印刷缓存 COREBOX `monster_large_FRONT.pdf` 第 8 页（与 C-017、[skill-ai 验收](./phase5-fanatic-i-skill-ai-2026-10-29.md) 一致）。按核心规则 R24 已确认的 Speed 栏位置，头部右侧有两枚蓝框靴印，提案为 Speed 2。底部四种姿态共用右侧骰点表。

| 姿态                   | d10 1–2 | d10 3–6 | d10 7–10 |
| ---------------------- | ------- | ------- | -------- |
| 进攻、防御、远程、辅助 | slot 1  | slot 2  | slot 3   |

slot 1–3 技能名与效果见 C-017 表；Sentence Rendered 仍按核心 R39 在回合开始替代选招，不由上表覆盖。

正式战斗目录现包含 Fanatic I（`monster_large:p008`）。I 级 Face the Threat 的 Fanatic 专属目标房显示 **`deployFanaticI`** 部署按钮（R-178 已接引擎与 `ruins-boss-room-actions.tsx`）。加入前的固定目录 `preFanaticTaskSources` 只用于旧档完整重放，验证成功后才升级目录。

---

<!-- 来源：docs/phases/phase5/phase5-fanatic-i-production-entry-review-2026-11-04.md -->

## Fanatic I 正式部署入口审核（R-178）

日期：2026-11-04。基线：main @ Fanatic I 战斗运行时与 R-169 几何已合入后。**Kyries 已确认 R-178**（[#583](https://github.com/Alpaca-go/ddbg-web/pull/583)）。

### 范围

- **本刀**：I 级 Face the Threat、`room:p013` + `deployFanaticI` → 显式 `startBattle`（R39 开战 Pyre）→ `finishDungeonBattle` 最小胜负回村；对标 Collector I 的 R-175 专用部署模式。
- **不做**：Fanatic II/III、翻 `room:p013` / `room_tile` 的 `usable`、扩大 `createCoreDungeonQuest` 白名单、`combatReady`、自然任务 Playwright（正式目录见 `phase5-fanatic-i-page-entry-review-2026-11-04.md`）。自然任务严格存档见 [phase5-fanatic-i-natural-save-2026-11-04.md](./phase5-fanatic-i-natural-save-2026-11-04.md)（本 PR 另刀）。

### 证据

| 项                             | 来源                                                                |
| ------------------------------ | ------------------------------------------------------------------- |
| 房间几何九区、B 高地、部署落点 | R-169、`packages/data/src/core/rooms/fanatic-room.build.ts`         |
| 专用部署与生产 finish          | **R-178**、[rulings.md](../../rulings.md#r-178)                     |
| Fanatic 进攻 / Pyre 远程开局   | R39、规格书 §14.5、`fanatic-i.ts` · `summon(battleStartPyre)`       |
| 先攻 4（Fanatic 3 + Pyre 1）   | `fanatic-i-combat-runtime.ts` · `expandFanaticIInitiativeDeckSides` |
| 专用命令与存档 schema          | `deployFanaticI`、`quest-save.ts`                                   |
| 目标房绑定文案                 | `objective-room-entry.ts` · `deployFanaticI`                        |
| 胜负交接                       | `ruins-i-finish.ts` · `fanatic` 身份                                |

### 实现要点

1. **`deployFanaticI`**（`fanatic-i-deploy.ts`）：准入与 `deployCollectorI` 同级（quest:p019、I 级、威胁/描述卡/出征计划/已绑定 `room:p013`、四姿态英雄、RNG 游标保留）；Fanatic 实体 `boss:fanatic:1` 落 `deployment.monsters.aggressive`（B）；`monsterStanceAreas` 写入获批怪物姿态区，供 `startBattle` 将 Pyre 落 **E**（非英雄远程 H）。
2. **`startBattle`**：沿用既有 `applyFanaticIPyreBattleStart`；生产路径优先 `battle.monsterStanceAreas.ranged`。
3. **`finishRuinsIBattle("fanatic")`**：击败记录 `defeatedRuinsBossIdentities: ["fanatic"]`；Pyre 仍须随 R39 在 Fanatic 死亡后移除（运行时已有）。

### 测试

- `fanatic-i-deploy.test.ts`：准入拒绝、九区/Fanatic B/无 Pyre 直至 startBattle/Pyre E/JSON 续接。
- `fanatic-i-finish.test.ts`：胜利清房与全灭 R-044 停点（显式夹具，不声称自然战役）。

### 已知限制

- 正式目录 / 页面部署冒烟见 #583 对标 #577；自然任务严格存档见 [phase5-fanatic-i-natural-save-2026-11-04.md](./phase5-fanatic-i-natural-save-2026-11-04.md)。
- Fanatic II/III 仍走 higher ruins 夹具，不经 `deployFanaticI`。

---

<!-- 来源：docs/phases/phase5/phase5-final-battle-page-entry-review-2026-11-04.md -->

## 最终战形态正式目录待核对

**R-187**（Kyries 确认 [#596](https://github.com/Alpaca-go/ddbg-web/pull/596)）。最终战生产部署见 **R-186**（[#595](https://github.com/Alpaca-go/ddbg-web/pull/595)）。Acc / 召唤 / Impending Doom 等最小运行时见既有 `ancestor*` / `gestating-heart-*` / `heart-of-darkness-*` 验收；本刀只接正式网页战斗目录与 `preFinalBattleBossCatalogTaskSources` 迁移。

数据来源：`darkest_boss_content.finalBattle` 形态 id 与 card id；印刷 COREBOX `DD_EN_COREBOX_CARDS_70_120_monsters_medium_FRONT.pdf` p105–p111、`monsters_large_FRONT.pdf` p18–p20；已入库 raw footer OCR 与 R-139（Heart footer）。

### Speed（核心 R24 · 靴印计数）

| 卡 id                 | 名称                 | 印刷页          | Speed | 备注                      |
| --------------------- | -------------------- | --------------- | ----- | ------------------------- |
| `monster_medium:p105` | Ancestor 1           | medium p105     | **3** | 三枚 confirmed speed 图标 |
| `monster_medium:p106` | Perfect Reflection   | medium p106–108 | **2** | 两枚靴印                  |
| `monster_medium:p109` | Imperfect Reflection | medium p109–111 | **1** | 一枚靴印                  |
| `monster_large:p018`  | Ancestor 2           | large p18       | **3** | 三枚靴印（既有 verified） |
| `monster_large:p019`  | Gestating Heart      | large p19       | **0** | 卡面无 speed 图标         |
| `monster_large:p020`  | Heart of Darkness    | large p20       | **0** | 卡面无 speed 图标         |

### 四姿态 d10 选招表（R-015 footer）

| 卡 id                 | d10 分段         | 技能 slot | 备注                                         |
| --------------------- | ---------------- | --------- | -------------------------------------------- |
| `monster_medium:p105` | 1–3 / 4–10       | 1 / 2     | slot 3 Time Heals All 仅 `boss_ability:p034` |
| `monster_medium:p106` | 1–5 / 6–10       | 1 / 2     | Reunion / We Are the Same                    |
| `monster_medium:p109` | 1–5 / 6–10       | 1 / 2     | It Chooses / We Are the Same                 |
| `monster_large:p018`  | 1–2 / 3–6 / 7–10 | 1 / 2 / 3 | 与 Fanatic III 同型 footer                   |
| `monster_large:p019`  | —                | 固定 1    | 仅 Dispersion；Ichor / 召唤走 boss_ability   |
| `monster_large:p020`  | 1–4 / 5–7 / 8–10 | 1 / 2 / 3 | 与 R-139 Impending Doom 一致                 |

### 目录与迁移

`DARKEST_BOSS_CATALOG_CARD_IDS` 现包含上述六张卡（含 Ancestor 1 部署时的 Reflections 支援卡 p106 / p109）。`deployFinalBattleForm`（R-186）不变。

加入前的固定目录 `preFinalBattleBossCatalogTaskSources`（叠在 `preMammothCystTaskSources` 上）只用于旧档完整重放，验证成功后才升级正式 `bossMonsters` 目录。

---

<!-- 来源：docs/phases/phase5/phase5-final-battle-production-entry-review-2026-11-04.md -->

## 最终战 `deployFinalBattleForm` 生产部署审核（R-186）

日期：2026-11-04。基线：main @ R-165 几何已合（#593 形）、`deployFinalBattleForm` 占位部署已合（#429）。**R-186 待 Kyries 确认**（本 PR）。

### 范围

- **本刀**：最终战补给与形态流程就绪后 · **`deployFinalBattleForm`** → 显式 **`startBattle`** → 形态间 **`finishDungeonBattle`** 续接；对标最暗中途 Boss **`deployMammothCystI`（R-184）** 生产几何，不用 `final-*-*` 占位 stance 区。
- **不做**：`combatReady: true`、`room_tile:p014:back` 的 `usable: true`、`ancestorGlory` 运行时、扩 `createCoreDungeonQuest` / `selectRoomTile`、自然战役严格存档、II/III、扩展包、Phase 6。

### 证据

| 项                          | 来源                                                         |
| --------------------------- | ------------------------------------------------------------ |
| 十一区与部署落点            | R-165、`packages/data/src/core/rooms/ancestor-room.build.ts` |
| 生产 deploy                 | **R-186**、[rulings.md](../../rulings.md#r-186)              |
| 命令与存档                  | `deployFinalBattleForm`、`quest-save.ts`                     |
| Summon / Nothingness 姿态区 | `FINAL_BATTLE_MONSTER_STANCE_AREAS`（E/B/A/J）               |

### 实现要点

1. **`readAncestorRoomProductionTile`**：`ancestorRoomSchema` 校验 JSON 中 `room_tile:p014:back`，要求 `geometryVerified` + `printReview: verified` + **`usable: false`**（与 R-184 相同：生产 deploy 不依赖 `usable: true`）。
2. **`deployFinalBattleForm`**：`roomTileBattleAreas` 十一区；英雄/怪物 `areaId` 来自 R-165 deployment；`monsterStanceAreas` 写入 BattleState；形态间续战保留英雄实体。
3. **依赖占位区的运行时**（Gestating Heart Summon、Absolute Nothingness、Ancestor 1 Replication 等）改读 **`FINAL_BATTLE_MONSTER_STANCE_AREAS`**（印刷 E/B/A/J），不再使用 `final-monster-*`。

### 测试

```bash
pnpm exec vitest run \
  packages/engine/tests/core/bosses/final/final-battle-deploy.test.ts \
  packages/engine/tests/core/bosses/final/gestating-heart-summon.test.ts \
  packages/engine/tests/core/bosses/ancestor/ancestor2-absolute-nothingness.test.ts
```

### 已知限制

- 各形态 Boss 技能与特殊能力完整 AI 仍 hold；`combatReady: false` 时只保证 Life/Dodge 与几何部署。
- `ancestorGlory` 等特殊区仍因 `usable: false` 不在 BattleArea 上激活（与 R-165 边界一致）。

---

<!-- 来源：docs/phases/phase5/phase5-mammoth-cyst-page-entry-review-2026-11-04.md -->

## Mammoth Cyst 正式目录待核对

**R-185** Kyries 已确认 [#593](https://github.com/Alpaca-go/ddbg-web/pull/593)。Mammoth Cyst 的真实部署见 **R-184**（[#592](https://github.com/Alpaca-go/ddbg-web/pull/592)），战后交接同 #592。Acc / Revivify / 召唤 White Cell 最小运行时见既有 `darkest-mammoth-cyst-*` 验收；自然任务与严格存档见 [phase5-mammoth-cyst-natural-save-2026-11-04.md](./phase5-mammoth-cyst-natural-save-2026-11-04.md)。

目视核对本地印刷缓存 COREBOX `monster_large_FRONT.pdf` 第 16 页（与 [mid-boss Acc 盘点](./phase5-darkest-mid-boss-skills-acc-2026-11-01.md)、A-01 Bulging Gaze / Digestion / Revivify 核图一致）。按核心规则 R24 已确认的 Speed 栏位置，头部右侧有一枚蓝框靴印，提案为 Speed 1。底部四姿态共用 Fanatic 同型 footer（两行 d10 表）：主行 1–4 / 9–10 → slot 1 / 3，次行 5–8 → slot 2。

| 姿态                   | d10 分段         | 技能 slot                                        |
| ---------------------- | ---------------- | ------------------------------------------------ |
| 进攻、防御、远程、辅助 | 1–4 / 5–8 / 9–10 | 1 / 2 / 3（Bulging Gaze / Digestion / Revivify） |

slot 3 Revivify 为 Self 技能，但卡面 footer 与 Fanatic I 一样把 slot 3 写入骰表（不同于 Shuffling Horror 的 Echoing，后者不进表）。White Cell 召唤与 boss_ability 替换行动仍走专用命令，不另改表。

正式战斗目录现包含 Mammoth Cyst（`monster_large:p016`）。quest:p018 最暗目标房显示 **`deployMammothCystI`** 部署按钮（R-184 已接 `darkest-boss-room-actions.tsx`）。加入前的固定目录 `preMammothCystTaskSources` 只用于旧档完整重放，验证成功后才升级目录。

---

<!-- 来源：docs/phases/phase5/phase5-mammoth-cyst-production-entry-review-2026-11-04.md -->

## Mammoth Cyst 正式部署入口审核（R-184）

日期：2026-11-04。基线：main @ R-164 几何已合、Mammoth Cyst Acc 最小运行时已合。**R-184 待 Kyries 确认**（本 PR）。

### 范围

- **本刀**：quest:p018 · `prepareDungeonBattle`（`prepareDarkestObjectiveBossRoom`）→ **`deployMammothCystI`** → 显式 **`startBattle`** → **`finishDungeonBattle`** 最小胜负回地图；对标 Shuffling Horror（R-182）/ Templars（R-180）/ Fanatic I（R-178）专用 deploy，不用 `prepareDungeonMonsters` + `deployDarkestMidBoss` 占位几何。
- **不做**：White Cell 开战预置、紫星 d10 落区、Speed·stance 目录页、`combatReady: true`、`usable: true`、扩 `createCoreDungeonQuest` 白名单、Ancestor、自然任务严格存档 Playwright、II/III、Phase 6。

### 证据

| 项                                                                    | 来源                                                                     |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| 十二区与部署落点                                                      | R-164、`packages/data/src/core/rooms/mammoth-cyst-room.build.ts`         |
| 专用 deploy 与 finish                                                 | **R-184**、[rulings.md](../../rulings.md#r-184)                          |
| Boss 进攻 / 目录卡                                                    | `darkest_boss_content.json` quest:p018 · `monster_large:p016` aggressive |
| 先攻 6（4 英雄 + 1 Boss 实体 + 目录 2 张 printed 补 1 张 monster 侧） | `expandDarkestMidBossInitiativeDeckSides` · `initiativeCards: 2`         |
| 命令与存档 schema                                                     | `deployMammothCystI`、`quest-save.ts`                                    |
| 绑房文案                                                              | `darkest-mid-boss-runtime.ts` · `deployMammothCystI`                     |
| 胜负交接                                                              | `darkest-finish-battle.ts` · `mammothCystProductionCombatActive`         |
| 沙盒按钮                                                              | `darkest-boss-room-actions.tsx`                                          |

### 实现要点

1. **`deployMammothCystI`**（`mammoth-cyst-i-deploy.ts`）：准入与已绑 `room:p024`、`bossEncounterPlan`、四姿态英雄、RNG 游标；`monster_large:p016` 进攻/**H**；四英雄均 **K**；`room_tile:p014:front` 十二区；**不**写入 `bossDeployment`。
2. **`prepareDarkestMidBossDeployment`** / **`deployDarkestMidBoss`**：quest:p018 **拒绝**，提示走 `deployMammothCystI`。
3. **`startBattle` / `finishDungeonBattle`**：复用最暗中途 Boss 既有路径；`combatReady` 保持 false；开战不预置目录 support 召唤物（White Cell 运行时 hold）。

### 测试

```bash
pnpm exec vitest run \
  packages/engine/tests/core/bosses/mammoth-cyst/mammoth-cyst-i-deploy.test.ts \
  packages/engine/tests/core/bosses/mammoth-cyst/mammoth-cyst-i-finish.test.ts \
  packages/engine/tests/core/bosses/darkest/darkest-mid-boss-runtime.test.ts \
  packages/engine/tests/core/bosses/darkest/darkest-mid-boss-initiative.test.ts \
  packages/engine/tests/core/darkest/darkest-finish-battle.test.ts \
  packages/engine/tests/core/darkest/darkest-ordinary-monster-deploy.test.ts
pnpm typecheck
```

### 已知限制

- Acc / 召唤测试在 R-164 真实区域上运行；White Cell Teleport 与紫星运行时仍 hold。
- 无 quest:p018 自然任务 Playwright（任务池/UI 未启用 basic-quests p018）。

---

<!-- 来源：docs/phases/phase5/phase5-prophet-i-production-entry-review-2026-11-04.md -->

## Prophet I 正式部署与骰点绑定待确认方案

日期：2026-11-04。基线：main `1fd4439d`（#570）。状态：Kyries 已确认 Q-153，记录为 R-173；本切片已实现。

### 已确认并实现的行为

1. 仅战役 I 级的 Face the Threat，实际迫近威胁为 Prophet I（描述卡 `boss_ability:p007`、战斗卡 `monster_large:p005`）、目标房已绑定 `room:p011` 时，允许专用命令部署。
2. 使用 R-167 的真实八区和十二条通路；Boss 初始进攻姿态在 E。英雄保留各自姿态：Aggressive 在 C、Support 在 D、Ranged 与 Defensive 在 H。保留战役伤口、压力、状态、装备及共享牌池。
3. 将 R-167 的橙色编号用于现有 `prophetRoomD10AreaTable`：

| d10 | 区域 |
| --- | ---- |
| 1–2 | A    |
| 3   | B    |
| 4   | C    |
| 5   | D    |
| 6   | E    |
| 7–8 | F    |
| 9   | G    |
| 10  | H    |

4. 部署不掷骰、不发奖励；显式 `startBattle` 洗先攻。沿用规格书 §14.5（核心规则 R38–R39）：先知每轮三次行动，第一次掷四颗 d10 放四张 Wooden Pew，第二次沿用卡面选招，第三次执行 Rubble of Ruin，每张长椅分别掷骰。复用已有能力结算，不重新定义落石数值。

### 确认依据

`docs/rulings.md` 的 R-167 明确限定：“不批准落石、掷骰表或Boss运行时准入”。R-172 的运行时批准只涉及 Necromancer I。现有先知运行时能够接收逻辑骰点绑定，但没有正式部署命令把获批图面接入；不能将几何批准自动扩大为本次运行时批准。

### 本条 PR 范围

仅接真实部署、八组骰点绑定和命令存档 schema。验证真实区域/容量/邻接、状态继承、无额外 RNG、严格入口拒绝、显式开战、第一/第三行动与 JSON 命令续接。保持 `room:p011 usable=false`，普通房间选择仍拒绝 Boss；不扩大任务白名单或其它等级准入。

后续再分 PR 完成胜负/回村、正式页面及自然任务严格存档回放；不以部署夹具宣称完整战役贯通。

### 本次核对结果

- R-167 已有完整几何、英雄部署、Boss 进攻部署及八组橙色编号。
- `prophet-i-room-runtime.ts` 已有八组完整性及区域存在检查。
- `prophet-i-combat-runtime.ts` 已有四骰放置、三次行动及逐长椅落石结算。
- `prophet-i.ts` 已定义三张先攻与三次行动；相关旧文案仍写生产几何 hold，接线时应改成实际剩余边界。
- 新增公开命令 deployProphetI 与存档 schema；从严格校验过的图面标记生成骰点表。

### 验证

部署、先知既有运行时与死灵法师部署共 3 文件 46 测通过，含 7 条先知部署场景。JSON 验证是机制夹具续接，不代表从任务起点严格存档自然回放。本地 typecheck、变动文件 ESLint/Prettier 与 build 均通过。固定代码提交 `e1bd9c3` 的[完整 CI](https://github.com/Alpaca-go/ddbg-web/actions/runs/41748851588)全部通过：全量单元/场景、typecheck、全仓 lint、build、Python 工具测试与完整 Playwright smoke；push 与 PR 两套检查均全绿。之后仅补本文验证记录。

---

<!-- 来源：docs/phases/phase5/phase5-shuffling-horror-page-entry-review-2026-11-04.md -->

## Shuffling Horror 正式目录核对

**R-183** Kyries 已确认 [#590](https://github.com/Alpaca-go/ddbg-web/pull/590)。Shuffling Horror 的真实部署见 **R-182**（[#589](https://github.com/Alpaca-go/ddbg-web/pull/589)），战后交接同 #589。Acc 最小运行时与 Lacerate / Echoing 效果见既有 `darkest-shuffling-horror-*` 验收；自然任务与严格存档见 [phase5-shuffling-horror-natural-save-2026-11-04.md](./phase5-shuffling-horror-natural-save-2026-11-04.md)。

目视核对本地印刷缓存 COREBOX `monster_large_FRONT.pdf` 第 17 页（与 [mid-boss Acc 盘点](./phase5-darkest-mid-boss-skills-acc-2026-11-01.md)、A-11 Lacerate 核图一致）。按核心规则 R24 已确认的 Speed 栏位置，头部右侧有一枚蓝框靴印，提案为 Speed 1。底部四种姿态共用右侧骰点表（与 Prophet I 同型 footer，分段不同于 Prophet）。

| 姿态                   | d10 1–7 | d10 8–10 |
| ---------------------- | ------- | -------- |
| 进攻、防御、远程、辅助 | slot 1  | slot 2   |

slot 1–2 技能名：Lacerate / Undulations。slot 3 Echoing Disassembly 由 boss ability 与专用命令处理，不进姿态选招表。

正式战斗目录现包含 Shuffling Horror（`monster_large:p017`）。quest:p016 最暗目标房显示 **`deployShufflingHorrorI`** 部署按钮（R-182 已接 `darkest-boss-room-actions.tsx`）。加入前的固定目录 `preShufflingHorrorTaskSources` 只用于旧档完整重放，验证成功后才升级目录。

---

<!-- 来源：docs/phases/phase5/phase5-templars-page-entry-review-2026-11-04.md -->

## Templars 正式目录待核对

**R-181 待 Kyries 确认**（本 PR）。Templars 的真实部署见 **R-180**（[#586](https://github.com/Alpaca-go/ddbg-web/pull/586)），战后交接同 #586。Acc 最小运行时与卡面效果见既有 `darkest-templars-skills-acc` 验收，本刀只接正式网页战斗目录与 `preTemplarsTaskSources` 迁移。

目视核对本地印刷缓存 COREBOX `monster_large_FRONT.pdf` 第 14–15 页（与 [mid-boss Acc 盘点](./phase5-darkest-mid-boss-skills-acc-2026-11-01.md)、[Torment 核图](./phase5-k018-templar-torment-2026-11-02.md) 一致）。按核心规则 R24 已确认的 Speed 栏位置，头部右侧有两枚蓝框靴印，提案为 Speed 2。底部姿态栏：进攻姿态单独 d10 表，防御/远程/辅助共用另一表。

| 姿态             | d10 分段         | 技能 slot                                                |
| ---------------- | ---------------- | -------------------------------------------------------- |
| 进攻             | 1–2 / 3–4 / 5–10 | 1 / 2 / 3（Torment / Body Slam 或 Stinger / Revelation） |
| 防御、远程、辅助 | 1–5 / 6–10       | 1 / 2                                                    |

slot 1–3 技能名与 Acc 见 `monster_large:p014`（Warlord）、`monster_large:p015`（Impaler）；Pit Toss / 完整 AI 仍 hold。

正式战斗目录现包含 Templar Warlord 与 Templar Impaler。quest:p017 最暗目标房显示 **`deployTemplarsI`** 部署按钮（R-180 已接 `darkest-boss-room-actions.tsx`）。加入前的固定目录 `preTemplarsTaskSources` 只用于旧档完整重放，验证成功后才升级目录。
