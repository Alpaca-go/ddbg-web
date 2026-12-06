# Cove 卡面、怪物、房间、板块与 Boss 审阅汇总（2026-11）

由 15 份 Cove 内容与印刷审阅记录归并而成（逐面几何提案另见 cove-tile-geometry-proposal-2026-11-29-v3.md）。

---

<!-- 来源：docs/reviews/cove-boss-catalog-review-2026-11-28.md -->

## Cove Boss 印刷目录审阅（2026-11-28）

状态：**资料层入库，不接运行时**。对照附件 `DD_EN_COVE_CARDS_70_120_Boss_Abilities_{FRONT,BACK}.pdf` 与 Cove 大型／中型怪物 FRONT PDF；普通 Boss 房 `room:cove:10`–`12` 已在 main，本刀不改。

### 印刷对照摘要

| 类别            | 张数 | 印刷来源                                | 规范输出                                                |
| --------------- | ---: | --------------------------------------- | ------------------------------------------------------- |
| Boss 能力／故事 |   18 | Boss Abilities p1–18                    | `normalized/extension/cove/boss_abilities.json`         |
| Boss 大型战斗   |    9 | monster_large FRONT p3–11               | `boss_combat_cards.json`（`size: large`, `role: boss`） |
| Boss 召唤物     |    6 | monster_medium FRONT p23／25／27／29–31 | 同上（`role: summon`）                                  |

#### 能力卡分组（已核实）

每位 Boss 各 **描述 I–III**（无 `ACTIONS / Round`）与 **能力 I–III**（含 `ACTIONS / Round`）：

| Boss         | 描述 p    | 能力 p    | 每轮行动（能力卡 FRONT） |
| ------------ | --------- | --------- | -----------------------: |
| Shambler     | p001–p003 | p004–p006 |                        1 |
| Siren        | p007–p009 | p010–p012 |                        2 |
| Drowned Crew | p013–p015 | p016–p018 |                        2 |

背面威胁／地牢效果以 `back.textLines` 原样保留；图标仍为 `{icon:…}` 占位，**Q-186**。

#### 战斗卡与房间关联

| 名称              | 等级  | ID                                         | 关联房间       |
| ----------------- | ----- | ------------------------------------------ | -------------- |
| Shambler          | I–III | `monster_large:cove:p003`–`p005`           | `room:cove:11` |
| Siren             | I–III | `monster_large:cove:p006`–`p008`           | `room:cove:10` |
| Drowned Crew      | I–III | `monster_large:cove:p009`–`p011`           | `room:cove:12` |
| Shambler Tentacle | I–III | `monster_medium:cove:p023`／`p025`／`p027` | —              |
| Drowned Anchorman | I–III | `monster_medium:cove:p029`–`p031`          | —              |

**未录入（刻意除外）**：`monster_large:cove:p001`–`p002`（Uca Major，留给 I 级普通高等级目录刀）；全册其余 medium 普通怪。

全部战斗／召唤目录项：`boss: true`、`poolEligible: false`、`combatReady: false`。

### 待确认

- **Q-186**：能力卡与战斗卡上的图标语义、技能数值、抗性／免疫与选招均未核准；未写入 `icon-dictionary` 或 `print-icon-additions`（R-048）。
- **Siren 召唤 Pelagic Grouper**（能力卡 p010–p012 正文提及）：本刀未收录对应中型战斗卡（非本 PR 范围中的 Tentacle／Anchorman 清单）。
- **Shambler Tentacle** 印刷名带行内图标；目录 `name` 取「Shambler Tentacle」纯文本，与 FRONT 首行一致。

### 明确未做

- Boss 战斗脚本、召唤部署、房间板块、出征与 Cove 战役牌堆洗牌。
- 修改已登记的 Cove Boss 房或使其进入普通房间／怪物池。
- 批新图标 hash；未改运行时引擎白名单。

### 验证

- `pnpm typecheck`、`pnpm lint`
- `packages/data/tests/cove/bosses/cove-boss-catalog.build.test.ts`
- `packages/data/tests/shared/extract/cove.test.ts`（既有房间／奇物；本刀 raw 断言在 catalog 测试内）

---

<!-- 来源：docs/reviews/cove-curio-review-2026-11-21.md -->

## Cove 奇物逐卡审阅（首批）

状态：**印刷已导入 16 张；压力与补给骰两图标沿用核心词典；其余 52 行保留 Q-186 停点，待 Kyries 逐卡核准。**

来源：`DD_EN_COVE_CARDS_63x88_CURIO_FRONT.pdf` / `BACK.pdf`（MG_DD_05_EN_COVE）**p1–16**。背面均为同一 Curio 图案，不提供额外效果。

### 已核对卡名（FRONT 逐页）

| 页码 | 名称                   |
| ---- | ---------------------- |
| p1   | Barnacle Crusted Chest |
| p2   | Barnacle Crusted Chest |
| p3   | Bas Relief             |
| p4   | Bas Relief             |
| p5   | Brackish Tide Pool     |
| p6   | Brackish Tide Pool     |
| p7   | Eerie Coral            |
| p8   | Eerie Coral            |
| p9   | Fish Idol              |
| p10  | Fish Idol              |
| p11  | Fish Carcass           |
| p12  | Fish Carcass           |
| p13  | Giant Oyster           |
| p14  | Giant Oyster           |
| p15  | Ship’s Figurehead      |
| p16  | Ship’s Figurehead      |

### 运行边界

- ID 为 `curio:cove:p001`–`p016`，16 张实体卡，共 64 行，不按同名合并。
- 仅 `12438e9a49`（压力 +1）与 `ae45f5bcb3`（补给骰）写入效果；其余行的 Cove 专有图标 hash 不在全局词典，按 R-048 保留 `effect: null` 与 **Q-186**。
- 未开放 Cove 地点出征；`locationCurioPool` / `curioPoolSchemaForLocation("cove")` 仅登记目录，供内容包过滤测试。
- 提取命令：`python3 tools/pipeline/extract-print/scripts/extract_cove_location.py --input <EN_FILES 根目录>`（Curio 默认；房间加 `--categories room`）。普通房间审阅见 [cove-room-review-2026-11-22.md](./cove-room-review-2026-11-22.md)。

---

<!-- 来源：docs/reviews/cove-drowned-crew-combat-review-2026-11-30.md -->

## Cove Drowned Crew I–III 战斗管线审阅（2026-11-30）

### 范围

- `boss_ability:cove:p013`–`p018`（描述 I–III + 战斗 I–III）
- `monster_large:cove:p009`–`p011`；召唤物 `monster_medium:cove:p029`–`p031`
- `boss:cove:drowned-crew:1`–`3`；`room:cove:12`
- Stygian +1 Crit：仅 `monster_large:cove:p009`–`p011`

### 印刷核对（2026-11-30）

- 技能行 **Crit / critDamage / Acc / damage**。
- 2026-12-04 复核大型 FRONT p9–11 和中型 FRONT p29–31。Drowned Crew 和 Anchorman 的黄色 Dodge 栏均为 **0 / 1 / 2**，各面一枚蓝色 Speed 图标，速度均为 **1**。Drowned Crew Life **66 / 100 / 139**，抗性 stun + bleed，免疫 shuffle。
- 选招 **1 = 1–2，2 = 3–4，3 = 5–10**。
- Mutiny 4t 按 **debuff** 录入；Boarding Clutch 出血按 bleed 录入。
- Anchorman Heave To!：III damage **7**（PNG 核对）；Self +Life 按 **heal** 录入；1t stun、2t debuff、Pull 3。

### 已落地

- 数据：`drowned_crew_i.json` / `drowned_crew_higher.json`；目录 `boss_abilities` / `boss_combat_cards` 标记 Drowned Crew 栈 `combatReady`
- 脚本：`boss:cove:drowned-crew:1`–`3`；先攻 2、每回合 2 行动
- 战斗：All Hands On Deck —— `prepareMonsterAction` 无 Anchorman 时召唤同级 Anchorman（`stanceArea`），代替本回合 Skill
- 威胁背面：Merry/Haunted/Eldritch Shanties 与 Repay/Repay More/Repay All 按印刷 **stub**
- `COVE_BOSS_DESCRIPTION_CARD_ID`：Drowned Crew `p013`–`p015`
- R-036：Stygian +1 Crit 写入 Drowned Crew 大型卡（不含 Anchorman）

### 2026-12-04 正式部署

- 12 号已签板块用于 Face the Threat。按核心规则书第 31 页，All Hands On Deck 取首个空姿态位，根据板块映射摆放锚工并将先攻洗入本轮。
- 房间卡 FRONT p12 的 Drowning Waters 作用于 G／H／J。怪物攻击这些区域内的英雄时 Acc +1。
- 复核 Mutiny 的 Debuff 4t 和 Heave To! 的自疗图标。Shanties 效果及 Repay 见 [12-02 审阅](./cove-boss-ability-runtime-2026-12-02.md)。Haunted Shanties 的最高 Life 并列按 Q-196 选姿态轨最靠前的单位。

### 验证

`pnpm typecheck` · `pnpm lint` · `cove-boss-catalog.build.test.ts` · `drowned-crew-*.test.ts` · `stygian-boss-crit.test.ts`

---

<!-- 来源：docs/reviews/cove-geometry-verified-sign-2026-12-02.md -->

## Cove 板块 geometryVerified 签字审阅（2026-12-02）

**状态**：草稿 PR [#877](https://github.com/Alpaca-go/ddbg-web/pull/877)，**先不合入**。权威几何正文：[cove-tile-geometry-proposal-2026-11-29-v3.md](./cove-tile-geometry-proposal-2026-11-29-v3.md)。

**基线**：`origin/cove` @ `b523cfaf3421b9c665a7f7ed9cf06258739be1a9`。

### 签字门栅（DDBG·规则书 / DDBG·开发）

`geometryVerified=true` **仅当**下列两项均满足：

1. **数据层**（`buildCoveRoomTileGeometry` 区域表、邻接、容量、部署）与 v3 正文一致；
2. **图谱**：入仓 `letter-maps/cove-NN.png` 与 v3 一致（R-048，不发明像素几何）。

上一轮草稿曾在无入库 letter-map 时仅按逻辑层对齐即签 01–06、08–12，**违约**；已按指令**撤回**该批新签。

**再签条件**：对应板块 letter-map 入仓、图谱与 v3 核对通过后，方可单独将该板 `geometryVerified` 翻为 true；`usable` / `runtimeReady` / `geometryComplete` 仍不在此刀翻开。

### 撤回执行（本轮）

| 号    | 撤回前（违约） | **撤回后（当前）**                              |
| ----- | -------------- | ----------------------------------------------- |
| 01–06 | true           | **false**                                       |
| 07    | false          | **false**（未签）                               |
| 08–10 | true           | **false**                                       |
| 11    | true           | **true**（tip 既有 Kyries t66u 签字，**保留**） |
| 12    | true           | **false**                                       |

全板 `usable=false`、`runtimeReady=false`、`geometryComplete=false` 未动。

### 各板 `geometryVerified` 终态

| 号    | geometryVerified | 数据层 v3                           | 图谱 letter-map                    |
| ----- | ---------------- | ----------------------------------- | ---------------------------------- |
| 01–06 | false            | 已录入（逻辑层）                    | **未入库**，待对齐后再签           |
| 07    | false            | B=4 等已录入                        | **未入库**；示意图 B 须标 4 后再签 |
| 08–10 | false            | 已录入（含 08 G=3、09 D=6、10 H=5） | **未入库**                         |
| 11    | **true**         | 已签                                | t66u 原签                          |
| 12    | false            | 已录入                              | **未入库**                         |

### 已核表值（本撤回未改）

05 H/I=5；07 B=4；08 G=3；09 D=6；10 H=5（红星区 H）；04 右侧沙地–珊瑚–水塘不另拆。

### 验证

见 PR 描述：几何构建测试与 Cove mechanics 相关退出码。

---

<!-- 来源：docs/reviews/cove-location-deck-review-2026-11-28.md -->

## Cove I 级地点牌堆审阅（数据登记）

状态：**仅数据目录 + 内容包隔离；未开放 Cove 出征、洗牌、回村守恒或存档重建。**

### 证据来源

- 印刷：`MG_DD_05_EN_COVE`（禁止用合并册页码作权威）。
- 怪物：`packages/data/normalized/extension/cove/monster_medium.json`，六种 I 级普通怪 p001 / p004 / p007 / p010 / p013 / p016，共 17 张实体页（#827 基准）。
- 奇物：16 张当地 + 核心 8 张通用（`locationCurioPool`，已有 Cove schema）。
- 房间：九张普通 `room:cove:01`–`09`；Boss 房 `10`–`12` 留在 `bossRoomSources`，`poolEligible: false`。
- 规则：核心 R9–R10（通用 + 当地怪物／奇物混池）；扩展 C1 口径对齐 Weald W3 的数据层做法。

### 牌堆构成（I 级普通）

| 子池              | 张数 | 说明                                            |
| ----------------- | ---- | ----------------------------------------------- |
| 通用怪物实例      | 31   | 核心 `monster_pool` I 级 `location: common`     |
| Cove 当地怪物实例 | 17   | `monster-deck:cove:p001`–`p017`，无大型映射副本 |
| 奇物              | 24   | 8 通用 + 16 `curio:cove:p001`–`p016`            |
| 普通房间          | 9    | `room:cove:01`–`09`                             |

当地怪物 `combatReady: false`；全部怪物卡仍 **Q-186** 未核准，不写战斗默认值。

### 明确排除（不进入 I 级普通牌堆）

`excluded-monsters.ts` 登记的 19 张：II/III 普通、三位 Boss、Siren/Shambler/Drowned Crew 召唤物等。不得自发明牌堆比例或准入。

### 停点 / 待确认

- **Q-186**：怪物技能、抗性、房间与奇物运行时效果未核准；本刀只登记实体身份。
- **II / III / Stygian**：无印刷牌堆表证据前不推算构成（比照 Weald 高等级独立刀）。
- **出征接线**：`buildCoveLevelOneLocationDecks` 仅供包过滤与目录校验；战役创建、RNG 洗牌、回村与存档待在后续刀。

### 验证入口

- `packages/data/tests/cove/monsters/monster-pool.test.ts`
- `packages/data/tests/cove/location-decks.test.ts`
- `packages/engine/tests/shared/core/content-packs.test.ts`（地点牌堆隔离）

---

<!-- 来源：docs/reviews/cove-monsters-ii-iii-review-2026-11-28.md -->

## Cove 剩余普通怪物（II／III 级）资料目录审阅

**日期**：2026-11-28  
**分支**：`cursor/cove-monsters-ii-iii-f5cd`（堆叠于 #827 `cursor/cove-monsters-catalog-3134`）  
**印刷来源**：`DD_EN_COVE_CARDS_70_120_monsters_medium_FRONT.pdf`、`DD_EN_COVE_CARDS_140x140_monster_large_FRONT.pdf`（附件威权；包内无对应 BACK PDF，raw 仍登记 BACK 路径占位）

### 本刀录入清单

| Canonical ID               | 名称          | 印刷等级 | 类别     | PDF 页（FRONT） | 份数 | 备注                                                                |
| -------------------------- | ------------- | -------: | -------- | --------------: | ---: | ------------------------------------------------------------------- |
| `monster_medium:cove:p018` | Uca Major     |       II | 中型     |         p18–p19 |    2 | `card_kind=large_monster_reference`（大型参考卡，印在 medium 套内） |
| `monster_large:cove:p001`  | Uca Major     |       II | 大型战斗 |              p1 |    1 | 与 p002 为两张独立实体各 1 印张                                     |
| `monster_large:cove:p002`  | Uca Major     |       II | 大型战斗 |              p2 |    1 | 同上                                                                |
| `monster_medium:cove:p020` | Squiffy Ghast |      III | 中型战斗 |         p20–p22 |    3 | Unholy - Back                                                       |

**输出文件**（与 I 级 `monster_medium.json` / `monster_large.json` 隔离）：

- `packages/data/normalized/extension/cove/monster_medium_higher.json`
- `packages/data/normalized/extension/cove/monster_large_higher.json`

构建入口：`buildCoveHigherMonsters` / `COVE_HIGHER_MONSTER_IDENTITIES`。

### 与 #827 I 级目录的关系

- I 级中型仍为 6 实体 / 17 印张（`COVE_LEVEL_ONE_MONSTER_IDENTITIES`）；I 级大型仍为 0。
- `sourcesForContentPacks` 与内容包测试仍只挂载 I 级 `monster_medium.json` / `monster_large.json`。
- II／III 不进 I 级遇遇池、不接入出征或当地牌堆。

### 待确认项

- **Uca Major 归属（Q-186 延展）**：印刷为 II 级 Eldritch - Beast - Front - Large 普通大型；部分任务文案提及「Uca Major / Deep Horrors」— 是否含 Boss 相关语义待 Kyries 裁定。本刀按**非 Boss 普通怪**录入资料层，**不**写入 Boss 刀或 I 级池。
- 图标 hash、抗性、技能效果语义仍按 **Q-186** 停点；全部 `verification.unverified`。

### 仍排除（Boss／召唤物，等 Kyries Boss 刀）

| ID                                       | 名称                            | 原因摘要                  |
| ---------------------------------------- | ------------------------------- | ------------------------- |
| `monster_medium:cove:p023`/`p025`/`p027` | Shambler Tentacle               | Shambler 召唤物 I–III     |
| `monster_medium:cove:p029`–`p031`        | Drowned Anchorman               | Drowned Crew 召唤物 I–III |
| `monster_large:cove:p003`–`p011`         | Shambler / Siren / Drowned Crew | 各 Boss I–III 大型战斗卡  |

登记于 `packages/data/src/cove/monsters/excluded-monsters.ts`（15 条；自 #827 的 19 条移除本刀录入的 4 条实体）。

### 明确未做

- 战斗运行时、怪物牌堆、出征／战役接哇。
- 新图标 hash 或词典变更。
- Playwright 冒烟变更。
- Boss（Shambler / Siren / Drowned Crew）及召唤物录入。

### 验证

- `pnpm typecheck`、`pnpm lint`
- `packages/data/tests/cove/monsters/monsters.build.test.ts`
- `packages/engine/tests/shared/core/content-packs.test.ts`（I 级隔离：medium=6、large=0；排除表 15 条）

### 印刷核图续接

- Uca Major：中型正面 p18 白色标记对应大型正面 p1，p19 黑色标记对应 p2。两张大型卡均为 Life 39、Dodge 1、Speed 1，立绘下的护甲为 R24 常驻 Protection。蓝色位移图标位于左侧抗性栏。进攻与防御 d10 1–5 选技能 1、6–10 选技能 2，远程与辅助固定技能 1。
- Uca Major 普通 II 级牌堆两张实体已接战斗。Arterial Pinch 施加 Bleed 3×3t 与 Debuff 2t，Tidal Slam 施加 Stun 1t 与 Push 3。I 级任务 p003 的跨级指定部署仍需单独验收。
- Squiffy Ghast：中型正面 p20 的 Offkilter Jig 确有四个黄色英雄目标标记，红色负面怪癖牌位于目标效果行、压力 +1 之后。印刷目标上限与现有目录写入的 2 不一致；当前批次保留 III 级战斗停点。

---

<!-- 来源：docs/reviews/cove-monsters-print-combat-2026-11-30.md -->

## Cove 普通怪物战斗数据印刷审阅（2026-11-30）

**分支**：`cursor/cove-monsters-ii-iii-f5cd`（基于 #835 头 `0ecb0ff…`，叠 #827）  
**印刷**：`MG_DD_05_EN_COVE` medium/large FRONT；对照 `print-notes-2026-11-30.md`  
**管线**：`attachVerifiedCoveMonster`（结构对齐 Weald `attachVerifiedWealdMonster`）

### 已录入（R-COVE-230 / R-COVE-232）

| Canonical ID               | 名称             |  级 | Speed | Life | 抗性 / 免疫（语义）         | 选招                                    |
| -------------------------- | ---------------- | --: | ----: | ---: | --------------------------- | --------------------------------------- |
| `monster_medium:cove:p001` | Pelagic Shaman   |   I |     3 |    8 | bleed                       | 进攻固定 3，其余 1–5/6–10               |
| `monster_medium:cove:p004` | Drowned Thrall   |   I |     1 |   10 | stun                        | 1–9/10                                  |
| `monster_medium:cove:p007` | Pelagic Grouper  |   I |     1 |    9 | bleed                       | 1–5/6–10                                |
| `monster_medium:cove:p010` | Deep Stinger     |   I |     1 |    7 | stun + bleed                | 1–5/6–10                                |
| `monster_medium:cove:p013` | Sea Maggot       |   I |     0 |    4 | stun                        | 仅技能 1                                |
| `monster_medium:cove:p016` | Pelagic Guardian |   I |     0 |   16 | bleed + shuffle 抗          | 1–8/9–10                                |
| `monster_medium:cove:p020` | Squiffy Ghast    | III |     3 |   33 | bleed 抗，stun 免           | 进攻／防御 1–3 / 4–10，远程／辅助固定 1 |
| `monster_large:cove:p001`  | Uca Major        |  II |     1 |   39 | stun + bleed 抗，shuffle 免 | 1–5/6–10                                |
| `monster_large:cove:p002`  | Uca Major        |  II |     1 |   39 | 同 p001                     | 同 p001                                 |

`monster_medium:cove:p018` 保持 `large_monster_reference`，不写入战斗面。

技能主行均按 **Crit / critDamage / Acc / damage**（无独立 dodge，未编造）。位移类副效（Push/Pull）仅在卡面文本明确时写入 `coveAttack.shuffle`；状态类副效**未**写入 `monsterEffectPlan`（词典未确认）。

### 与 #860 父审核数字对齐说明

本 PR **未合入** Boss 栈；下列与 `print-notes-2026-11-30.md` / #860 已核对表一致（由 `coveAttack` 字段承载）：

- Pelagic Grouper、Sea Maggot、Drowned Thrall、Pelagic Guardian、Pelagic Shaman、Squiffy Ghast：与附件表各技能 Crit/Acc/距离行一致。
- Deep Stinger、Uca Major：按本次 PNG/PDF 复核（附件新对照）。
- Uca Major 第三枚防御栏图标在 extract 归入 `resistances_icons` 队列，语义按印刷记为 **shuffle 免疫**（`shuffleImmune: true`），与卡图 Immunities 栏一致。

### 仍待确认（效果图标）

| 实体             | 技能                          | 印刷副效（未写入语义 effects）            |
| ---------------- | ----------------------------- | ----------------------------------------- |
| Deep Stinger     | Shocker                       | 1t stun? + 1t debuff/blight? + 未命名图标 |
| Deep Stinger     | Salty Gouge                   | 2×2t bleed? + 2t 副效 + 未命名图标        |
| Sea Maggot       | Brine                         | 2t 副效 + 未命名图标                      |
| Pelagic Guardian | Octosestus / Barnacle Barrier | 2t 副效、Self 增益行                      |
| Uca Major        | Arterial Pinch                | 3×3t + 2t 副效图标语义                    |

### 明确未做

出征 / 战役 / 当地牌堆、新词典 key、Boss 或召唤物改动、Playwright 变更。

### 验证

- `pnpm typecheck`、`pnpm lint`
- `packages/data/tests/cove/monsters/monsters.build.test.ts`
- `packages/engine/tests/shared/core/content-packs.test.ts`

### 2026-12-03 普通出征接线

Pelagic Grouper（medium FRONT p7–9）的 Seaward Slash 与 Spearfishing 均无附加效果行。正式 I 级地点牌堆的三张副本已接入战斗，使用本稿核对的攻击、抗性与选招记录。旧存档可从可信回放恢复原占位目录，继续严格校验牌序、游标和玩家状态。

| 怪物                       | 接线进度与剩余复核                                                                                                                        |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Deep Stinger（p10–12）     | 三张副本已接正式战斗。Shocker 结算 Stun 1t、Debuff 1t、Disease。Salty Gouge 结算 Bleed 2×2t、Debuff 2t、Disease。                         |
| Sea Maggot（p13–15）       | 三张副本已接正式战斗。Brine 结算 Debuff 2t、Disease。Siren 召唤物同一处修正在独立 Boss PR。                                               |
| Pelagic Guardian（p16–17） | 两张副本已接正式战斗。Octosestus 施加 Bleed 2×2t，Barnacle Barrier 无需攻骰，施加自身 Guard 1t、Buff 2t。Siren 的 II 级召唤版本仍待比对。 |
| Drowned Thrall（p4–6）     | 三张副本已接正式战斗，2026-12-04 核对见下。                                                                                               |
| Pelagic Shaman（p1–3）     | 三张副本已接正式战斗，2026-12-04 核对见下。                                                                                               |

图标依据见 [12 月 3 日 13 枚词典记录](./cove-kyries-2026-12-03-13-icons-dictionary.md) 与 [10 点伤口核准](./cove-t62u-merged-into-2026-12-03.md)。

II 级 Uca Major 的 Arterial Pinch 现有提取为 Bleed 3×3t、Debuff 2t，Tidal Slam 为 Stun 1t、Push 3。两张大型卡的色标与中型参考卡配对仍待核图。III 级 Squiffy Ghast 的 Offkilter Jig 红卡已核准为负面怪癖图标，具体结算与准入见下方 Q-193。

### 普通 I 级战斗面复核

对照中型怪物 FRONT p7、p10、p13、p16 与核心规则书 R24。Pelagic Grouper 和 Deep Stinger 都是 Dodge 1、Speed 2。Pelagic Grouper 在进攻／防御固定用技能 1，远程／辅助固定用技能 2。Sea Maggot 和 Pelagic Guardian 都是 Dodge 0、Speed 1，胸甲标记为常驻 Protection。Guardian 左栏还印有位移抗性。以上复核只涉及普通出征目录，Boss 召唤面另行对齐。

### 2026-12-04 Pelagic Shaman

逐页核对 Cove 中型怪物 FRONT p1–3，并按核心规则书 p19–20、p24（规格书 §6.5、§6.10）解释属性栏、效果作用域和姿态组。I 级后排三张副本使用 Life 8、Dodge 1、Speed 3、流血抗性。进攻固定使用技能 3，防御、远程和辅助共用 d10 表，1–5 使用技能 1，6–10 使用技能 2。

- Stress Wave 精确射程 2，以英雄最多的区域为目标，最多选两名英雄。自身 Push 1，命中目标压力 +1。
- Call of the Deep 精确射程 1，选择伤口最多的友方怪物，平手按姿态。该目标治疗 9 并获得 Buff 2t，结算不掷攻击骰。
- Ceremonial Cut 精确射程 0，选择最近英雄。Crit 1/伤害 6，Acc 7/伤害 3。

普通出征场景覆盖牌堆部署、开战校验、无攻击骰的治疗和增益、进攻姿态固定选招，以及仅 Shaman 为占位的旧档严格回放。Siren III 的单独召唤目录与 Boss 出征另行接线。重新生成 Cove 怪物目录时同步带入基线已经登记的印刷图标语义。

### 2026-12-04 Drowned Thrall

逐页核对 Cove 中型怪物 FRONT p4–6。I 级前排三张副本使用 Life 10、Dodge 0、Speed 1 和眩晕抗性。四种姿态共用 d10 表。1–9 使用 Gargling Grab，10 使用 The Revenge。

- Gargling Grab 精确射程 0，选择最近的一名英雄。命中目标压力 +1。
- The Revenge 精确射程 1，以英雄最多的区域为目标，最多四名英雄共用一次攻骰。自身先 Pull 1，命中目标压力 +1。整次攻击结算完毕后，自身只承受一次 10 点伤口，按核心规则书 p24–25 处理阵亡、补位与胜负。10 点伤口采用 [12 月 3 日 F56 核准](./cove-t62u-merged-into-2026-12-03.md)。

17 张 I 级当地实体的参战断言和旧占位存档已验证。The Revenge 的测试使用正常选招和位移续接命令，覆盖四目标共享攻骰、一次性自身伤口、阵亡补位和最后一只怪物阵亡时判胜。III 级 Squiffy Ghast 的后续复核见下方。

### 2026-12-04 Squiffy Ghast

逐页核对 Cove 中型怪物 FRONT p20–22。III 级后排三张副本使用 Life 33、Dodge 4、Speed 3、流血抗性和眩晕免疫。进攻／防御共用选招表，d10 1–3 使用技能 1，4–10 使用技能 2。远程／辅助固定使用技能 1。卡面栏位和姿态组按核心规则书 p24 解释。

- Maddening Shanty 精确射程 2，选择最远的一名英雄。自身 Pull 2，命中目标 Debuff 2t、压力 +2。
- Offkilter Jig 精确射程 2，以英雄最多的区域为目标，最多四名英雄。自身 Push 2，目标效果行依次印有压力 +1 和红色负面怪癖牌。按原页补齐提取中的红卡位置及原行核对，已核实的目标上限和效果写入规则数据。

[Q-193 已确认](../rulings.md#q-193)。Offkilter Jig 按姿态顺序处理每名命中并存活的英雄，先结算压力 +1，存活者再抽一张负面怪癖。第四怪癖沿用核心规则书 p26，需替换时从下一名目标续接。三张副本已接 III 级普通遭遇，旧档占位目录走严格回放兼容。最终集中核验覆盖姿态、四目标、压力致死时跳过抽牌、第四怪癖选择与旧档。

---

<!-- 来源：docs/reviews/cove-punchboard-review-2026-11-28.md -->

## Cove 打孔板审阅（2026-11-28）

状态：**印刷 FRONT 已导入 1 页；盒内未见 Punchboard BACK。** 仅登记 `packages/data/extract/extension/cove/raw/punchboard.json`（`ddbg-raw-v1` / `kind: sheet`）。不建 normalized、不接运行时或 U-04 立牌映射。

依据：Cove 印刷包 + `docs/rulings.md`（R-001）；不自发明几何或未核实图标（R-048）。印刷 PDF 不提交仓库。

### 来源与范围

| 项目         | 内容                                                  |
| ------------ | ----------------------------------------------------- |
| 文件         | `MG_DD_05_EN_COVE/DD_EN_COVE_PUNCHBOARD_FRONT.pdf` p1 |
| BACK         | **无**（盒内未找到；`sources[].back` = `null`）       |
| 版面 trim    | 145.0 × 95.0 mm（不按核心盒 `punchboard_*` 尺寸类别） |
| Canonical ID | `punchboard:cove:p001`（1 页 / 1 条目）               |

重跑提取（本地 EN_FILES 根目录；仅需 FRONT PDF；`assemble` 允许 `back=None`，见 `ddbg_extract/assemble.py`）：

```bash
## 将 DD_EN_COVE_PUNCHBOARD_FRONT.pdf 置于
##   <EN_FILES>/DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_05_EN_COVE/
## 在仓库根目录用 Python 依赖 PyMuPDF 运行 stage1 + assemble，
## K.SOURCES = [('punchboard', <front_rel>, None, 'sheet', 'extension')]
## 再将 card.id 中 :extension: 替换为 :cove: 写入
## packages/data/extract/extension/cove/raw/punchboard.json
```

Weald 侧已有一键脚本 `extract_weald_location.py`（含双面 punchboard）；Cove 盒内无 BACK 时 **不要** 强行登记 `DD_EN_COVE_PUNCHBOARD_BACK.pdf`。

### 印刷物件盘点（FRONT p1）

| 类型                 |      数量 | 可读文字 / 编号             | 备注                                                                |
| -------------------- | --------: | --------------------------- | ------------------------------------------------------------------- |
| 英雄立牌（拱形剪影） |         2 | `MAN-AT-ARMS`、`FLAGELLANT` | 与 Weald 打孔板同为 2 名扩展英雄立牌；各 1 枚，底部 DwarvenAxe 标签 |
| 其他指示物           | 0（本页） | —                           | 无额外 token／筹码文字；粉线模切区不编运行时语义                    |

提取器 `lines` 合并为单段：`MAN-AT-ARMS FLAGELLANT`；`icons` 为空（无带 hash 的图标聚类）。

### 与仓库前例的对照

- **可循模式**：Weald `extract/extension/weald/raw/punchboard.json`（`category: punchboard`、`punchboard:<pack>:p001`、保留真实 `trim_mm`）。ID 规范 §3 注明 punchboard **目前只有 raw**。
- **未做**：`src/<pack>/punchboard/`、normalized JSON、引擎／UI 接线、`tools/pipeline` Cove 脚本默认列表（当前 `extract_cove_location.py` 未含 punchboard 且假定双面 PDF）。

### 停点（Q-186）

- 立牌模切几何、Rubine 刀线及 PNG 导出：**Q-186**；沿用 R-048，不写入全局图标词典。
- 英雄立牌与 `hero_stat:cove:*`／桌面 `punchboard_token` 占位映射：**U-04** 仍未裁定；本批不映射颜色或 slug。

### 内容包隔离

- `cardContentPack` → `cove`；条目仅在启用 Cove 内容包的数据上下文中出现。
- 不修改核心／Weald 打孔板 raw；不改 `icon-dictionary`。

### 明确未做

Boss／Stygian／英雄 II·III 切片、零容量运行时、任务卡全流程、图标词典、印刷几何导出脚本扩展、出征与战役入口。

---

<!-- 来源：docs/reviews/cove-quest-ii-iii-review-2026-11-28.md -->

## Cove II/III 级普通任务印刷目录审阅稿

状态：**2026-11-28 资料刀**——II/III 十张印刷目录与 FRONT-only raw；**未**写入 `basicQuests`、**未**接出征或 Cove 地点战役。堆叠于 #832（I 级目录）；本刀自 `quest_cards.json` 移除 `excludedQuestIds`，改入独立 `quest_cards_higher.json`。

依据：`DD_EN_COVE_CARDS_70_120_quests_FRONT.pdf` p6–p15；R-001、R-048。`source.back` 均为 `null`。

### 架构

| 文件                      | schema                            | scope                              |
| ------------------------- | --------------------------------- | ---------------------------------- |
| `quest_cards.json`        | `ddbg-cove-quest-cards-v1`        | `level_one_normal`（p1–p5，不变）  |
| `quest_cards_higher.json` | `ddbg-cove-quest-cards-higher-v1` | `level_two_three_normal`（p6–p15） |

生成器：`buildCoveHigherQuestCards`；共享底栏解析：`quest-cards.parse.ts`（与 I 级共用 `COVE_QUEST_TOKEN_HASH`）。校验：`packages/data/tests/cove/quests/quest-cards-higher.build.test.ts`。

等级判据：正面 `{icon:e1c34ea8a2} II|III`（与 I 级同级图标；**待 Kyries 单独裁定**正面等级语义，未编 ruling）。

### 录入清单（p6–p15）

| ID                |  页 | 级  | 名称             |                                            休息点 | 已裁定底栏 counts   |
| ----------------- | --: | --- | ---------------- | ------------------------------------------------: | ------------------- |
| `quest:cove:p006` |   6 | II  | Deep Waters 2    |                                                 8 | dark×1、treasure×1  |
| `quest:cove:p007` |   7 | II  | Unclean Waters 2 |                                                12 | dark×1、treasure×1  |
| `quest:cove:p008` |   8 | II  | Deep Horrors 2   |                                                12 | dark×1              |
| `quest:cove:p009` |   9 | II  | The Deep Ones    |                                                 8 | dark×2              |
| `quest:cove:p010` |  10 | II  | Eldritch Purging |                                                12 | dark×1、treasure×2  |
| `quest:cove:p011` |  11 | III | Deep Waters 3    |                                                 8 | dark×1、treasure×1  |
| `quest:cove:p012` |  12 | III | Unclean Waters 3 |                                                12 | dark×1、treasure×1  |
| `quest:cove:p013` |  13 | III | The Deep Ones 2  |                                                 8 | dark×2              |
| `quest:cove:p014` |  14 | III | The Shipwrecks   |                                                 4 | curio×2、treasure×1 |
| `quest:cove:p015` |  15 | III | Tainted Trinkets | **待确认**（`null`；印刷为 `- Tainted Trinkets`） | dark×2、curio×1     |

与 #832 排除表对照：**一致**（名称、页码、休息点除 p015 外均可从印刷数字前缀读取）。

#### 与印刷 / raw 的差异

- **p015 休息点**：标题行为 `- Tainted Trinkets`，正面无休息点数字；目录 `restPoints: null`，待 Kyries 确认是否另有印刷来源或规则默认值。
- **p007 / p012 SPECIAL**：印刷 `{icon:6a5aaf626a}`（II）与 `{icon:c491fb0b8e}`（III）腐蚀图标不同；仅保留 `specialRuleLines` 原文，未发明数值。
- **p008**：SPECIAL 写明 Uca Major / Squiffy Ghast 优先生成；**本刀不**录入怪物卡。
- **p013**：III 版 Deep Ones 含 Squiffy Ghast；仅文字登记。
- **p014**：搜捞 Areas 与 idol 机制；仅 `specialRuleLines` 存印刷原文。

### 底栏 hash

#### 已写入 `distribution.counts`（与 Weald 同 hash）

| Hash         | Kind     |
| ------------ | -------- |
| `af3ce426ec` | dark     |
| `67dc216fc3` | curio    |
| `a488fd5ff1` | treasure |

#### 待确认（R-048，未写入 counts）

按卡 `distribution.source` 登记；**不按图形相似度自动合并**：

| Hash                       | 典型出现                  | 备注                                      |
| -------------------------- | ------------------------- | ----------------------------------------- |
| `2efab15a07`               | p008–p009、p011–p015      | 疑 objective（对照 Weald `d3a3e38ee9`）   |
| `37173ff105`               | p015                      | 疑 empty（对照 `6f701b5f5f`）             |
| `2140042d06`               | 多张                      | 疑 trap（对照 `e7b30e2005`）              |
| `7608a63135`               | p006–p007、p010–p012      | 疑 lair（对照 `1154a8a4d4`）              |
| `be78e95113`               | p006–p007、p010–p012      | kind 待确认                               |
| `04e53fa5cc`、`3ee6243549` | p008–p009、p014           | kind 待确认                               |
| `afe6664db9`               | p013                      | kind 待确认                               |
| `e473d2b695`               | p010                      | kind 待确认                               |
| `a2e7f1dd7b`               | p006–p007、p011–p012 底栏 | Weald 同款灰色数量角标，**不是**分布 kind |

### 明确未做

- 未修改 `basicQuests` / `questDefinitions`、`questsForCampaignLevel`、`sandboxEmbarkQuests`、Cove 地点战役。
- 未批新图标 hash、未改 `icon-dictionary-v1.8` / `print-icon-additions`。
- 未新增 `verifiedRules` / 出征专用字段（`setAsideRoomCardIds`、`monsterDrawScope` 等）。
- Stygian、Boss、英雄 II/III、零容量运行时：范围外。

### 验证

- `pnpm typecheck`、`pnpm lint`
- `packages/data/tests/cove/quests/`、`packages/data/tests/shared/extract/cove.test.ts`、`core-catalog-identities`（含 `quest_cards_higher.json`）

---

<!-- 来源：docs/reviews/cove-quest-review-2026-11-28.md -->

## Cove I 级普通任务印刷目录审阅稿

状态：**2026-11-28 资料刀**——仅 I 级五张印刷目录与 FRONT-only raw；**未**写入 `basicQuests`、**未**接出征或 Cove 地点战役。

依据：单包 `MG_DD_05_EN_COVE`、`DD_EN_COVE_CARDS_70_120_quests_FRONT.pdf`（15 页）；R-001、R-048。不使用 The Darkest Heroes 合并册。

### 背面 PDF（BACK）

| 项目                                      | 状态                                                                                                                    |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `DD_EN_COVE_CARDS_70_120_quests_BACK.pdf` | **盒内与本仓库均未收录**；`extract/extension/cove/raw/quest.json` 的 `sources[0].back` 为 `null`，卡牌无 `faces.back`   |
| 等级判据（本刀）                          | 正面首行 `{icon:e1c34ea8a2} I\|II\|III`（与 Weald 正面等级徽同类，**待 Kyries 单独裁定**，未编 ruling）                 |
| Weald 对照                                | Weald 等级以背面 `Quest` + 核心等级徽为准；Cove 本批无 BACK，II/III 排除仅登记 raw 与 `excludedQuestIds`，不进 I 级目录 |

重新生成 FRONT-only 提取：

```bash
python3 tools/pipeline/extract-print/scripts/extract_cove_location.py \
  --input <EN_FILES 根> --categories quest
```

（若 BACK 不存在，脚本自动 `back: null`。）

### 本刀纳入（I 级，FRONT p1–p5）

| ID                |  页 | 名称                      | 休息点 | 已裁定底栏 counts   |
| ----------------- | --: | ------------------------- | -----: | ------------------- |
| `quest:cove:p001` |   1 | Test the Waters           |     12 | curio×1、treasure×1 |
| `quest:cove:p002` |   2 | Deep Waters               |      8 | dark×1、treasure×1  |
| `quest:cove:p003` |   3 | Deep Horrors              |     12 | dark×1              |
| `quest:cove:p004` |   4 | Unclean Waters            |     12 | dark×1、treasure×1  |
| `quest:cove:p005` |   5 | Purify the Eldritch Signs |     12 | dark×2、treasure×1  |

规范化：`packages/data/normalized/extension/cove/quest_cards.json`（`ddbg-cove-quest-cards-v1`）。  
生成器：`buildCoveLevelOneQuestCards`；校验：`packages/data/tests/cove/quests/quest-cards.build.test.ts`。

#### 印刷底栏 hash → kind（已写入 `distribution.counts`）

仅 **与 Weald `WEALD_QUEST_TOKEN_HASH` 完全相同 hash** 的品种：

| Hash         | Kind     |
| ------------ | -------- |
| `af3ce426ec` | dark     |
| `67dc216fc3` | curio    |
| `a488fd5ff1` | treasure |

#### 底栏 hash 待确认（R-048，未写入 counts、未改词典）

下列 hash 出现在对应卡 **XP 行之后** 的底栏；**不**按与 Weald/Core 图形相似度自动合并：

| Hash                       | 出现任务（FRONT 页）   | 备注                                      |
| -------------------------- | ---------------------- | ----------------------------------------- |
| `2efab15a07`               | p001、p003、p005       | 疑 objective（对照 Weald `d3a3e38ee9`）   |
| `37173ff105`               | p001、p002、p004、p005 | 疑 empty（对照 `6f701b5f5f`）             |
| `2140042d06`               | p001–p005 多张         | 疑 trap（对照 `e7b30e2005`）              |
| `7608a63135`               | p002、p004             | 疑 lair（对照 `1154a8a4d4`）              |
| `be78e95113`               | p002、p004             | kind 待确认                               |
| `584507e207`               | p001                   | 重叠检出候选；未裁 kind                   |
| `04e53fa5cc`、`3ee6243549` | p003                   | kind 待确认                               |
| `a2e7f1dd7b`               | 多张                   | Weald 同款灰色数量角标，**不是**分布 kind |

SPECIAL 内图标（如房间编号 `0db3807e84`、区域 `9120cba1df`、伤口 `4d5b975539`、腐蚀 `c491fb0b8e`、补给 `dfb88662b8`）**不**当作底栏房间代币。

#### SPECIAL 原文（运行时未登记）

- **p001**：预留房间 2/5/8、目标房内取样、任务卡伤口上限 6 等——仅 `specialRuleLines` 存印刷原文。
- **p002**：Curio 房一律开战。
- **p003**：印刷写明 **Uca Major** 优先生成——仅保留文字，**本 PR 不**录入该怪物卡。
- **p004**：击杀 Cove 怪物承受腐蚀（图标 `c491fb0b8e`）。
- **p005**：预留房间 1/9、补给转化等——待后续刀。

未新增 `verifiedRules` / `verifiedRuleRulings`，未发明 `setAsideRoomCardIds`、`monsterDrawScope` 等出征字段。

### 排除清单（II/III，FRONT p6–p15）

| ID                |  页 | 正面等级 | 名称（raw 标题行） |                                休息点（若有） |
| ----------------- | --: | -------- | ------------------ | --------------------------------------------: |
| `quest:cove:p006` |   6 | II       | Deep Waters 2      |                                             8 |
| `quest:cove:p007` |   7 | II       | Unclean Waters 2   |                                            12 |
| `quest:cove:p008` |   8 | II       | Deep Horrors 2     |                                            12 |
| `quest:cove:p009` |   9 | II       | The Deep Ones      |                                             8 |
| `quest:cove:p010` |  10 | II       | Eldritch Purging   |                                            12 |
| `quest:cove:p011` |  11 | III      | Deep Waters 3      |                                             8 |
| `quest:cove:p012` |  12 | III      | Unclean Waters 3   |                                            12 |
| `quest:cove:p013` |  13 | III      | The Deep Ones 2    |                                             8 |
| `quest:cove:p014` |  14 | III      | The Shipwrecks     |                                             4 |
| `quest:cove:p015` |  15 | III      | Tainted Trinkets   | 正面无数字前缀（raw 为 `- Tainted Trinkets`） |

登记于 `quest_cards.json` → `excludedQuestIds`；不进 `cards[]`。

### 明确未做

- 未修改 `packages/data/src/core/quests/basic-quests.ts`（`questDefinitions` / `basicQuests`）。
- 未改 `questsForCampaignLevel`、`sandboxEmbarkQuests` 或 Cove 地点战役。
- 未批 hash、未改 `icon-dictionary-v1.8` / `print-icon-additions`。
- Stygian、Boss、PvP、英雄 II/III、板块几何、零容量运行时、大型怪物：本刀范围外。

### 内容包隔离

- 目录 ID 均为 `quest:cove:p00x`，`cardContentPack` → `cove`。
- 仅选 `core` 时，`questsForContentPacks` **不**含 Cove 任务（Cove 未进 basicQuests，与 Weald 已登记任务的差异见测试说明）。

---

<!-- 来源：docs/reviews/cove-room-review-2026-11-22.md -->

## Cove 普通房间首批审阅（2026-11-22）

状态：**印刷已导入 12 面；九张普通房间与三张 Boss 房分类已按卡面证据登记。效果全文保留 `printedLines`，全部 **Q-186** 停点。未开放 Cove 地点出征或房间牌堆。**

依据：Cove 规则书（`DD_EN_COVE_RULES`）+ `docs/rulings.md`（R-001）；不自发明几何或未核实图标（R-048）。印刷 PDF 不提交。

### 来源与范围

- 房间：`MG_DD_05_EN_COVE/DD_EN_COVE_CARDS_63x88_rooms_FRONT.pdf` p1–12，BACK 同页。
- 原始数据：`packages/data/extract/extension/cove/raw/room.json`（12 页 / 12 张）。
- 房间目录：`packages/data/normalized/extension/cove/room.json`（`ddbg-cove-room-v0`）。普通房为 `room:cove:01`–`09`，Boss 房为 `room:cove:10`–`12`，记录 `boss: true` 与 `poolEligible: false`。

重跑提取（本地 EN_FILES 根目录指向 Kyries 印刷包）：

```bash
python3 tools/pipeline/extract-print/scripts/extract_cove_location.py \
  --input "<EN_FILES 根>" --categories room
pnpm --filter @ddbg/pipeline normalize
```

### 普通 / Boss 分类依据

| 页码 | 解析名称               | 分类     | 依据                      |
| ---- | ---------------------- | -------- | ------------------------- |
| 1    | Eldritch Augmentation  | 普通     | 无 `BOSS` 行；编号 1—标题 |
| 2    | Flooded Room           | 普通     | 同上                      |
| 3    | The Hoarders           | 普通     | 同上                      |
| 4    | Buried Treasures       | 普通     | 同上                      |
| 5    | Twin Idols             | 普通     | 同上                      |
| 6    | Lairs in Tunnels       | 普通     | 同上                      |
| 7    | Shipwreck              | 普通     | 同上                      |
| 8    | Sea Rites              | 普通     | 同上                      |
| 9    | Temple of the Deep One | 普通     | 同上                      |
| 10   | Siren’s Room           | **Boss** | 独立一行 `BOSS` + 10—标题 |
| 11   | Shambler’s Room        | **Boss** | 独立一行 `BOSS` + 11—标题 |
| 12   | Drowned Crew Room      | **Boss** | 独立一行 `BOSS` + 12—标题 |

Boss 房与普通房共用 `room.json`，牌堆准入仍为 `poolEligible: false`。

### 效果转录与停点

- 全部正文与 `{icon:…}` 占位保留在 `printedLines`；未将任何 Cove 专有图标 hash 写入全局词典。
- 下列 hash 在多处重复出现，**仅作聚类定位**（如 `432714b571` 地点带、`15276792e1` 区域指代），不授予运行时语义：
  - 共享点缀：`432714b571`、`427c35ebd8`、`42fd3c115f`、`6fb6fe3130` 等。
  - 效果相关候选（待核）：`919bf24e2f`（p5 Acc）、`765d55822b`/`742ba183d6`（p3/p7 金币）、`3d72d38b38`（p7 Trap）、`2847746df8`/`388026d6e1`（p8 push／伤害）、`f53dfff5f0`（p10 Boss 压力）等。
- 所有普通房间 `pendingReview` = **Q-186：Cove 普通房间效果待 Kyries 逐卡核准**；Boss 来源 `pendingReview` = Boss 专属刀待核准。

### 内容包隔离

- ID 命名：`room:cove:p001`–`p009`（普通）、`room:cove:p010`–`p012`（Boss 来源）。
- `cardContentPack` → `cove`；`core` / `core+weald` 战役来源不含 `sources.cove`。
- 勾选 `core+cove` 时 `CoveQuestSources` 可携带 `rooms`（9）与 `bossRoomSources`（3），**不**改变 `coreQuestSources.rooms` 核心九房，也不接线出征。

### 明确未做

- Stygian 房间、Tiles／板块几何、零容量接线、usable 翻转、任务堆／地点战役、怪物战斗与 Boss 部署、存档 schema 变更。

---

<!-- 来源：docs/reviews/cove-room-tile-review-2026-11-28.md -->

## Cove 板块首批印刷目录（2026-11-28）

状态：**十二面印刷来源均已 verified（FRONT/BACK 各 6 页）。几何提案见 [几何审阅 2026-11-28](./cove-room-tile-geometry-review-2026-11-28.md)；`geometryVerified` 仍 false，未接线部署或牌堆。**

依据：`MG_DD_05_EN_COVE` 的 `DD_COVE_TILES_FRONT.pdf` / `DD_COVE_TILES_BACK.pdf`（各 6 页）；R-001、R-048。

### 来源

| 路径                                                             | 说明                               |
| ---------------------------------------------------------------- | ---------------------------------- |
| `packages/data/extract/extension/cove/raw/dungeon_tile.json`     | 6 页 sheet；FRONT+BACK 双 PDF 提取 |
| `packages/data/normalized/extension/cove/room_tile_catalog.json` | `ddbg-cove-room-tile-catalog-v0`   |
| 房间名称绑定                                                     | `room.json` 十二张房间卡           |

重跑（本地 EN_FILES 根目录）：

```bash
## 将双 PDF 置于 MG_DD_05_EN_COVE/ 后重跑提取（geometry 分支已提交更新 raw）
python3 tools/pipeline/extract-print/scripts/ddbg_extract/stage1.py  # 或沿用仓库已提交的 raw
pnpm exec vitest run packages/data/tests/cove/tiles/room-tile.build.test.ts
```

### 十二张身份与分类

| 板块 ID             | 房间名                 | 分类     | FRONT 核准         | 预期印刷面 |
| ------------------- | ---------------------- | -------- | ------------------ | ---------- |
| `room_tile:cove:01` | Eldritch Augmentation  | 普通     | FRONT p1 · 数字 1  | verified   |
| `room_tile:cove:02` | Flooded Room           | 普通     | BACK p1 · 数字 2   | verified   |
| `room_tile:cove:03` | The Hoarders           | 普通     | FRONT p2 · 数字 3  | verified   |
| `room_tile:cove:04` | Buried Treasures       | 普通     | BACK p2 · 数字 4   | verified   |
| `room_tile:cove:05` | Twin Idols             | 普通     | FRONT p3 · 数字 5  | verified   |
| `room_tile:cove:06` | Lairs in Tunnels       | 普通     | BACK p3 · 数字 6   | verified   |
| `room_tile:cove:07` | Shipwreck              | 普通     | FRONT p4 · 数字 7  | verified   |
| `room_tile:cove:08` | Sea Rites              | 普通     | BACK p4 · 数字 8   | verified   |
| `room_tile:cove:09` | Temple of the Deep One | 普通     | FRONT p5 · 数字 9  | verified   |
| `room_tile:cove:10` | Siren's Room           | **Boss** | BACK p5 · 数字 10  | verified   |
| `room_tile:cove:11` | Shambler's Room        | **Boss** | FRONT p6 · 数字 11 | verified   |
| `room_tile:cove:12` | Drowned Crew Room      | **Boss** | BACK p6 · 数字 12  | verified   |

偶数号 BACK 已按 `DD_COVE_TILES_BACK.pdf` 对照；几何提案见几何审阅稿，未写入 normalized 几何目录。

### 停点

- 全部条目：`geometryVerified=false`、`geometryComplete=false`、`usable=false`、`runtimeReady=false`。
- 全部十二张：`geometryVerified=false`；`pendingReview` 含 R-048 几何停点及 Q-186（普通）/ Boss 专属刀说明。

### 内容包

- `cardContentPack` → `cove`；`CoveQuestSources.roomTileCatalog` 为可选字段，**未**接入 `sourcesForContentPacks` 过滤或棋盘部署。
- 普通板块 `poolEligible=true` 仅表示目录登记可进未来普通牌堆资格位，当前未接线。

### 明确未做

Stygian 板块、零容量运行时、usable 翻转、出征板块选择器、Boss 部署几何、存档迁移、引擎邻接结算。

---

<!-- 来源：docs/reviews/cove-shambler-combat-review-2026-11-30.md -->

## Cove Shambler I–III 战斗管线审阅（2026-11-30）

### 范围

- `boss_ability:cove:p001`–`p006`：`combatReady` + `textOnly:false`
- `monster_large:cove:p003`–`p005`、`monster_medium:cove:p023`/`p025`/`p027`
- `room:cove:11`；`boss:cove:shambler:1`–`3`
- Stygian +1 Crit：仅 `monster_large:cove:p003`–`p005`

### Kyries t66u / t67u（2026-11-30）已落地

| 项              | 决议                                                                                       |
| --------------- | ------------------------------------------------------------------------------------------ |
| Speed           | Shambler 1，Tentacle 3                                                                     |
| 抗性 / 免疫     | Shambler：`blight+bleed+debuff` / 免疫 `stun+shuffle`；触手：抗性 `stun`，免疫 `[]`        |
| 技能 1/2 summon | 触手 &lt;2 补至 2；**ranged + support**                                                    |
| Lament          | `stun` 1t + stress +1；末效 **光照 −1**（`light` 原语 → `battle.light`）                   |
| 开战            | Shambler aggressive+defensive；触手 remote+support                                         |
| 选招            | 骰表接入；`unverified: false`                                                              |
| 村庄            | I Unfortunate Events 双抽；II Dreamlight；III Dark Sun（准备日 −1，min 1）                 |
| Altar           | 战斗内 `useShamblersAltar`：`room_tile:cove:11` 已签 C/I 绿区 + 1 行动；地城房间阶段待确认 |

构建源：语义 key，无 hash。词典新图标在 #850，不叠入 #856。

### 保持（勿回退）

dodge、II 技能 1–2 `critDamage` 3、Clapperclaw buff 2t、Torch→0、触手上限 2、Thick Darkness

### 仍待

- 祭坛地城房间阶段：英雄板块站位与探索行动预算（room:cove:11 FRONT p11）
- #850：`debuff` / `light` / F7→`stun` 图标

### 验证

`pnpm typecheck` · `pnpm lint` · `cove-boss-catalog.build.test.ts` · `shambler-i*.test.ts` · `stygian-boss-crit.test.ts`

---

<!-- 来源：docs/reviews/cove-siren-combat-review-2026-11-30.md -->

## Cove Siren I–III 战斗管线审阅（2026-11-30）

### 范围

- `boss_ability:cove:p007`–`p012`（含描述 I–III 与战斗 I–III）
- `monster_large:cove:p006`–`p008`；召唤物见下表
- `boss:cove:siren:1`–`3`；`room:cove:10`
- Stygian +1 Crit：仅 `monster_large:cove:p006`–`p008`

### t70u 印刷回改（2026-11-30）

- 技能行 **Crit / critDamage / Acc / damage**；Pressure Crash 距离 **2**。
- Siren Speed **1 / 2 / 3**；抗性 **bleed**；免疫仅 **stun**。
- 召唤全技能按印刷录入；目录 **level** 为印本等级（Squiffy **III**，其余多为 **I**）。
- 无独立 dodge 印刷则不填 dodge。

### 召唤物 ID（遭遇对照）

| 遭遇 | Devour（slot 2）           | Pressure Crash（slot 1）   |
| ---- | -------------------------- | -------------------------- |
| I    | `monster_medium:cove:p007` | `monster_medium:cove:p013` |
| II   | `monster_medium:cove:p004` | `monster_medium:cove:p016` |
| III  | `monster_medium:cove:p001` | `monster_medium:cove:p020` |

### 已落地

- 数据：`siren_i.json` / `siren_higher.json`（t70u 重建）；目录 `boss_abilities` / `boss_combat_cards` 标记 Siren 栈 `combatReady`
- 脚本：`boss:cove:siren:1`–`3`；先攻 2、每回合 2 行动
- 战斗：Devour / Pressure Crash 技能结算后 `targetArea` 召唤（`playMonsterSkill` 与 **Crowded 多目标** `playMonsterSkillTargets` 均已挂链）
- 威胁背面：按印刷原文登记 **Songs in the Dark** / **Luring Tunes**（`stub`，见待确认）
- `COVE_BOSS_DESCRIPTION_CARD_ID`：Siren II/III 描述卡 `p008`/`p009`
- R-036：Stygian +1 Crit 写入 Siren 大型卡

### 待确认 / hold

- Brine 2t 图标、The Revenge「10」、Barnacle Barrier、Call of the Deep、Shaman 技能 3 选招、Ghast 2t/红卡效果
- **Song of Desire** / **Luring Tunes** / **Songs in the Dark** 完整运行时
- 召唤姿态 `support`；#845 几何

### 验证

`pnpm typecheck` · `pnpm lint` · `cove-boss-catalog.build.test.ts` · `siren-*.test.ts` · `stygian-boss-crit.test.ts`

---

<!-- 来源：docs/reviews/cove-stygian-rooms-review-2026-11-28.md -->

## Cove Stygian 普通房间印刷目录审阅（2026-11-28）

状态：**九张 Stygian 房间 FRONT 已提取并写入 `packages/data/normalized/extension/cove/stygian_rooms.json`（`ddbg-cove-stygian-rooms-v1`）。效果全文保留 `printedLines`，全部 **Q-186** 停点。未接 Stygian 运行时、未开放 Cove 地点出征或房间牌堆。**

依据：官方 Cove 印刷包 `MG_DD_05_EN_COVE`；核心规则书 p.36 Stygian mode（Stygian Room Cards 替换 standard Room Cards；Boss 技能 Crit +1）；R-001、R-048。Cove 规则书组件表列「9 Stygian Room Cards」——本批按 **Weald 已确认程序**类推：**九张 Stygian 替换同名、同编号的九张 Cove 普通房间**（`stygian_room:cove:NN` → `room:cove:NN`，`NN` 为 `01`–`09`），不替换 Boss 房（10–12）、不触碰核心 17 张 Stygian。

### 来源与范围

| 项目       | 内容                                                                                                 |
| ---------- | ---------------------------------------------------------------------------------------------------- |
| 印刷 FRONT | `MG_DD_05_EN_COVE/DD_EN_COVE_CARDS_63x88_rooms_Stygian_FRONT.pdf`（9 页）                            |
| 印刷 BACK  | **无**（盒内无 Stygian BACK、亦无普通房间 BACK 可类推）；`source.back` = `null`                      |
| Raw        | `packages/data/extract/extension/cove/raw/stygian_room.json`（`n_unique=9`，`sources[0].back=null`） |
| 普通对照   | [Cove 普通房间审阅（2026-11-22）](./cove-room-review-2026-11-22.md) `room:cove:01`–`09`              |
| 规范化输出 | `packages/data/normalized/extension/cove/stygian_rooms.json`                                         |
| 抽取脚本   | `tools/pipeline/extract-print/scripts/extract_cove_location.py`（`stygian_room` 类别；BACK 可选）    |

### ID 方案（已采用）

| 印刷页 | Canonical ID           | 替换目标       | 名称（与普通过同名）   |
| ------ | ---------------------- | -------------- | ---------------------- |
| p1     | `stygian_room:cove:01` | `room:cove:01` | Eldritch Augmentation  |
| p2     | `stygian_room:cove:02` | `room:cove:02` | Flooded Room           |
| p3     | `stygian_room:cove:03` | `room:cove:03` | The Hoarders           |
| p4     | `stygian_room:cove:04` | `room:cove:04` | Buried Treasures       |
| p5     | `stygian_room:cove:05` | `room:cove:05` | Twin Idols             |
| p6     | `stygian_room:cove:06` | `room:cove:06` | Lairs in Tunnels       |
| p7     | `stygian_room:cove:07` | `room:cove:07` | Shipwreck              |
| p8     | `stygian_room:cove:08` | `room:cove:08` | Sea Rites              |
| p9     | `stygian_room:cove:09` | `room:cove:09` | Temple of the Deep One |

- Raw 提取 ID 仍为页码形 `stygian_room:cove:pNNN`；构建器映射为房间族 v2（见 [id-naming-rules.md](../id-naming-rules.md) §2）。
- 每张卡 `expeditionRoomPoolEligible: false`：明示 **不得** 进入 I 级普通远征房间牌堆；仅在启用 `cove` 内容包且未来 Stygian 出征流程接线后参与替换。

#### 待确认（无新增裁定号）

| 编号   | 内容                                                                                                                           |
| ------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Q-186  | 九张卡面效果与图标语义须 Kyries 逐卡对照普通房核准差异（持续时间加长、数值变更等），本批**不**写入 `reviewedEffect` 或运行时。 |
| 待确认 | Cove Stygian 出征与 Boss +1 Crit 是否完全类推 Weald（R-036 / R-272 路径）；本 PR **不** 声明已开放 Cove Stygian 战役。         |

### 印刷肉眼差异（资料备注，未核准）

以下仅作导入备注，**不构成规则核准**；正式差异以 Kyries 对照 FRONT 图像为准。

| 编号 | 普通房已知效果段（Q-186 停点）   | Stygian 印刷备注（待 Q-186）                      |
| ---- | -------------------------------- | ------------------------------------------------- |
| 01   | Circle of Protection: Support    | 正文含独立效果段，需对照是否与普通仅时长/数值不同 |
| 02   | Deep Pool（跳过首行动）          | 需对照 Stygian 是否加长 debuff/限制               |
| 03   | Stash（2 行动搜刮）              | 需对照行动/奖励是否加码                           |
| 04   | Unearth（抽饰品）                | 需对照消耗与后果                                  |
| 05   | Running Water / Cursed / Blessed | 多区域效果，需逐段对照                            |
| 06   | Sharp Stones / Hideout           | 需对照伤害与持续时间                              |
| 07   | Old Storage（骰子表）            | 需对照骰面与伤害                                  |
| 08   | Sea Waters / Rite of the Deep    | 需对照 push/stress 数值                           |
| 09   | Echo of the Deep                 | 需对照是否与普通相同或加强                        |

### 本 PR 未做

- Stygian 房间效果运行时、`runtimeReady`、战役 `stygianRoomRules` 接线。
- Cove 地点出征、房间牌堆、Stygian 模式村庄入口。
- 板块几何、`room_tile_geometry` 变更（卡面地图似复用普通板块，未写入新几何）。
- 全局图标词典或 R-048 新 hash 命名。
- Boss 房（10–12）Stygian 印刷（不存在）。

### 验证

- `packages/data/tests/cove/rooms/stygian-rooms.build.test.ts`：九张可再生、FRONT-only 来源、`source.back=null`、替换关系、包隔离、`Q-186` 停点。
- `packages/data/tests/shared/extract/cove.test.ts`：Stygian raw 正反面页码与命名空间。
- 质量闸门：`pnpm typecheck`、`pnpm lint`、`pnpm test`（含 `@ddbg/data` 相关用例）。
