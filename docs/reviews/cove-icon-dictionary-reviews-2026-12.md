# Cove 图标词典与指纹核对汇总（2026-12）

由 6 份 Cove 图标词典与角标/暗房/巢穴指纹核对记录归并而成。

---

<!-- 来源：docs/reviews/cove-b4b6-quantity-badge-merge-2026-12-03.md -->

## Cove B4/B6 灰色数量角标词典并入审阅（2026-12-03）

### 依据

- Kyries **2026-12-03**（Asia/Shanghai）在「Cove 扩展」群点名：**「B4B6确定并入 a2e7f1dd7b」**。
- 语义此前已确认：`afe6664db9`（清单 B4）、`e473d2b695`（清单 B6）均为任务底栏**房间数量灰色角标**，不是分布 `kind`；不新建独立角标词条（对齐 **R-240** / **R-249**）。
- 入库口径：项目既有 **copy-key keep-hash / `merged_into=`**（notes）；保留 Cove 印刷指纹，语义并入已有数量角标 `a2e7f1dd7b`（`decor` / `printIcon("decor", 262)`）。
- #873 代批稿曾把 B4/B6 与陷阱房模板混写；**代批≠点名**。本 PR 不 cherry-pick #873，仅对 `quest_cards_higher.json` 做 `WRITE_NORMALIZED=1` 与现行构建器对齐（p10/p13 `source` 待确认列表去掉 B4/B6）。

### 本次改动

| 文件                                                                   | 说明                                                                                                        |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `packages/data/dictionary/print-icon-additions.json`                   | rank 1094/1095 更新 notes（2026-12-03 点名、非分布 kind、`merged_into=a2e7f1dd7b`）                         |
| `packages/data/src/cove/quests/quest-cards.parse.ts`                   | 注释补充 B4/B6 点名；数量角标仍经 `printIcon("decor", 1094\|1095)`，**不**写入底栏 kind 计数                |
| `packages/data/normalized/extension/cove/quest_cards_higher.json`      | `WRITE_NORMALIZED=1` 重建：p10/p13 `source` 待确认列表去掉 B4/B6；**不**将 B4/B6 写入 `distribution.counts` |
| `packages/data/tests/cove/dictionary/cove-b4b6-quantity-badge.test.ts` | 词典与 `distributionSource` 闸门                                                                            |

### 故意未做

- 未改 `docs/rulings.md`，未落盘新 R 编号。
- 未改 `5281dfacce` / `1154a8a4d4` / `be78e95113` / `584507e207` / `af3ce426ec` 相关裁定与数据。
- 未将 B4/B6 登记为任务底栏 `kind` 或扩容 `COVE_QUEST_TOKEN_HASH`。
- 未动 geometry / runtime / Siren / Boss / Curio / Warrens / 英雄 / PvP。
- **先不合入** `origin/cove` 或 `origin/main`（草稿 PR）。

### 验证

```bash
pnpm exec vitest run packages/data/tests/cove/dictionary/cove-b4b6-quantity-badge.test.ts
pnpm exec vitest run packages/data/tests/cove/quests/quest-cards-higher.build.test.ts
pnpm exec vitest run packages/data/tests/cove/quests/quest-cards.build.test.ts
```

### 待确认

- `7608a63135`、`2140042d06`、`be78e95113` 等待 Kyries 后续点名后再写入底栏 kind 映射（本 PR 不动）。

---

<!-- 来源：docs/reviews/cove-curio-14-hash-dictionary-2026-12-02.md -->

## Cove 奇物 14 枚 hash 词典落盘审阅（2026-12-02）

状态：**草稿 PR**，base `cove` @ `b523cfaf`。先不合入。

**依据**：Kyries 2026-12-02（Cove 扩展群）确认、`docs/handoffs/cove-icon-decisions-confirmed-2026-12-02-curio-14-hash.json`、既有 `docs/handoffs/cove-icon-decisions-confirmed-2026-11-28.json`（t16u–t20u 数据已写入 `print-icon-additions.json` rank 984–997）、DDBG·开发裁定（copy-key keep-hash，对照 #873）。

### 14 枚（各自 iconId，抄语义 key）

| 新哈希                                   | 源 key                             |
| ---------------------------------------- | ---------------------------------- |
| `eebbb64c26`、`fd239b3b43`               | `bleed`                            |
| `d05cfb9165`                             | `blight`                           |
| `604a7d83ac`、`8585fa8523`               | `debuff`                           |
| `011ae63e02`、`bbe8342098`               | `gold`（卡面 5/10 为数值，非图标） |
| `188b149a77`、`bc4c4c71d2`、`51ee2324e3` | `draw_negative_quirk`              |
| `4fbd5890e2`、`4bfe02849b`               | `draw_positive_quirk`              |
| `1951b03736`                             | `disease`（无 `draw_disease`）     |
| `780a0a8ba6`                             | `draw_trinket`                     |

不写 `merged_into` 字段；不把 14 枚并进源词条同一 iconId。

### 誊写修正

`curio:cove:p011`（Fish Carcass）：第 2 行 = 裸 `{icon:188b149a77}`（负面怪癖）；第 3 行 = `1 {icon:d05cfb9165} 3t`（腐蚀）。由 `buildCoveCurios` 使用 `p011:front:3/4` 源定位，不再误用 `p002` 行。

### 测试

- `packages/data/tests/cove/dictionary/cove-curio-14-hash-dictionary.test.ts`
- `packages/data/tests/cove/curios/curio.build.test.ts`（含 p011 断言）
- `packages/data/tests/shared/dictionary/semantics.test.ts`（回归）

重建：`node tools/pipeline/scripts/build-print-icon-index.mjs`（本 PR 新增 `p011` 源键）。

### 故意未做

- 未改 `docs/rulings.md`（无 R-274）
- 未翻 `geometryVerified` / 村庄战役入口 / 英雄 II·III / Warrens PvP
- 未叠 #867–#874；未改 Cove Curio 除 p011 2–3 行外的其他誊写
- 未接 Cove 奇物效果运行时（仍 Q-186 停点；仅词典 + 目录）
- 全仓 Prettier 漂移未扫

### 待确认

- 无（本批 14 枚归属 Kyries 2026-12-02 已确认）。其余未批 Cove 奇物 hash 仍 Q-186。

---

<!-- 来源：docs/reviews/cove-dark-room-584507e207-2026-12-03.md -->

## Cove p001 Dark Room 指纹 `584507e207`（2026-12-03）

### Kyries 口径

写法 B（copy-key keep-hash + notes `merged_into=`）：

- `584507e207` 保留为 Cove 印刷指纹；
- 语义挂已有 dark room 词条 `af3ce426ec`（`print-icon-additions` rank 1128）；
- 不替换底栏 `{icon:…}`、不并入 `af3ce426ec` 或核心 `9664a6209e` 的指纹。

原话记录：「07 用 named merged_into 的方式，`584507e207` 是 dark room，也是 named merged_into」。

### 落盘范围

| 层                                    | 改动                                          |
| ------------------------------------- | --------------------------------------------- |
| `print-icon-additions.json`           | rank **1232** 新行                            |
| `print-icon-index` / `icon-semantics` | 重建登记 sources 与 `room_type` alias         |
| `COVE_QUEST_TOKEN_HASH`               | `quest:cove:p001:front:10` → `dark`           |
| `quest_cards.json` p001               | `distribution.counts` 加 `dark:1`，合计 **8** |

**未做**：`be78e95113` lair 映射（#883）、`docs/rulings.md`、Warrens / 英雄 / PvP / Siren / #876。

### p001 底栏 counts（后）

| kind      | count |
| --------- | ----: |
| objective |     2 |
| empty     |     1 |
| dark      |     1 |
| curio     |     1 |
| treasure  |     1 |
| trap      |     2 |
| **合计**  | **8** |

印刷行仍使用 `{icon:584507e207}`，未改为 `af3ce426ec`。

### 合入提示

- 本 PR **draft**，base `origin/cove`，**先不合入** `origin/cove` 与 `origin/main`。
- rank 1232 与 #883 Lair 草案撞车；若两刀都合入需错开 rank。

---

<!-- 来源：docs/reviews/cove-kyries-2026-12-03-13-icons-dictionary.md -->

## Cove 词典：Kyries 2026-12-03 点名 13 枚

日期：2026-12-03  
基线：`origin/cove` @ `b523cfaf3421b9c665a7f7ed9cf06258739be1a9`（tip rank 1231）  
范围：仅 `print-icon-additions.json` rank **1232–1244**；**先不合入** `origin/cove` 与 `origin/main`。

权威语义：Kyries 2026-12-03 Cove 审阅 README（`Cove-未审图标-2026-12-03`）；`LANDING-t62u-pending62-review.json` 仅作清单编号对照。E31「地图灯火」、F90「PROT」、I40「不建议入库」等旧审口径**作废**。

### 为何不写 `merged_into`

Kyries 对本批只点名气 semantic **key**，未逐枚指定 canonical `merged_into` 目标 hash。同类 Cove 批次（t59u / t62u / t66u）惯例为：

- 保留 Cove 印刷 **iconId**（copy-key keep-hash）；
- 语义字段从已确认模板 **拷贝** `key` / `kind` / `group` / `meaning_*`；
- 在 `notes` 用 **「不并入指纹：<模板 hash>」** 记录目视近邻，**不**写 `merged_into=`。

规则书亦已声明：F6 / F26 不与其它 life 条目合并；I40 不硬挂 `occupancy_pips_with_high_ground`。本刀遵循同一口径。

### 写入清单（13）

| 清单 | iconId       | rank | key                    | 备注                                       |
| ---- | ------------ | ---- | ---------------------- | ------------------------------------------ |
| F6   | `0f98c11a08` | 1232 | `life`                 | 图内 60；`value=60`，`value_in_glyph=true` |
| F26  | `3954e5a006` | 1233 | `life`                 | 图内 30；`value=30`，`value_in_glyph=true` |
| F27  | `3b173828d1` | 1234 | `skill_number`         | 技能编号                                   |
| F13  | `1d881fa183` | 1235 | `debuff`               | 与 F50/F112/F51 不互并                     |
| F50  | `6e3eba6f1a` | 1236 | `debuff`               |                                            |
| F112 | `f809025a0b` | 1237 | `debuff`               |                                            |
| F63  | `9ef3662236` | 1238 | `bleed`                | 模板 `784ec4fe7a` 仅作「不并入指纹」       |
| F72  | `a94f653061` | 1239 | `damage`               | 图内 2；`value=2`，`value_in_glyph=true`   |
| F80  | `c3ad16245d` | 1240 | `disease`              |                                            |
| I25  | `6c5de8d976` | 1241 | `loot_token_placement` | 对齐 I70 / `f9f205b9e1` 字段               |
| E31  | `9a4d9c733a` | 1242 | `monster_support`      | **新 key**；非 PvP 站位                    |
| F90  | `d47ccadef0` | 1243 | `negative_quirk`       | **新 key**；非 `draw_negative_quirk`       |
| I40  | `a1f68d40d7` | 1244 | `high_ground`          | **新 key**；非组合容量高地                 |

### 刻意未动

- F35 / F51 / F103（已在 tip rank 1229–1231）
- 夹 03 skill_art、残裁边框、#876 运行时、raw 印刷源、`docs/rulings.md`
- 与 #883 / #887 的 rank 1232 冲突：合入前须由人工错开 rank（本 PR 不改其它草稿）

### 验证

```bash
node tools/pipeline/scripts/build-print-icon-index.mjs
node tools/pipeline/scripts/build-icon-semantics.mjs
pnpm exec vitest run packages/data/tests/shared/dictionary/cove-kyries-2026-12-03-icons.test.ts packages/data/tests/shared/dictionary/semantics.test.ts
```

---

<!-- 来源：docs/reviews/cove-lair-be78e95113-dictionary-2026-12-03.md -->

## Cove 巢穴房 `be78e95113` 词典与任务底栏 counts（2026-12-03）

**状态**：审阅稿；**先不合入** `origin/cove` 或 `origin/main`。

### 依据

- Kyries 2026-12-03（Asia/Shanghai）在「Cove 扩展」群点名：Cove 印刷 hash `be78e95113` 为巢穴房（lair room），出现于任务 **p002、p004、p006、p007、p010、p011、p012**（2026-11-29 批次已确认语义，此前因无独立 Lair Room `room_type` 词条而未入 counts）。
- **R-111**：核心任务分布 `{icon:5281dfacce}`→kind **lair**（本刀不把 `5281dfacce` 改为 confirmed `room_type`）。
- **R-249**：Weald `{icon:1154a8a4d4}`→kind **lair**（本刀不并入 Weald 指纹）。
- 对照 Weald `WEALD_QUEST_TOKEN_HASH` + `parseWealdQuestDistributionLines` 写法，在 Cove 侧以 `printSourceIcon("…quest:cove:p002:front:8")` 登记同一 kind。

### 本刀改动

1. `print-icon-additions.json` rank **1232**：**Lair Room／巢穴房**，`be78e95113` 独立词条（非陷阱语义；不拷贝 `2140042d06`）。
2. `COVE_QUEST_TOKEN_HASH` 增加 `lair` 映射；`parseCoveQuestDistributionLines` 自然计入底栏 counts。
3. 重建 `quest_cards.json`、`quest_cards_higher.json`（受影响卡的 `distribution.counts` 含 `lair`，底栏合计与印刷角标一致）。

### 故意未做

- 不叠 PR #868／#873；不改出征／R-046 开图逻辑本身。
- 不动 `584507e207`、`afe6664db9`、`e473d2b695`；不把 `5281dfacce`／`1154a8a4d4` 升格为 confirmed `room_type`。
- 不改 `docs/rulings.md`、不新增 R 编号落盘。
- 不翻 `geometryVerified`／`usable`／`runtimeReady`；不开放 II/III 出征、Warrens、PvP 等。

### 验证

- `pnpm --filter @ddbg/data test`（Cove quest build 用例 + 词典 semantics）。
- `node tools/pipeline/scripts/build-print-icon-index.mjs --check`
- `node tools/pipeline/scripts/build-icon-semantics.mjs --check`

### 待确认

- v1.8 player_aid 仍无已确认 **Lair Room** 模板图；本词条以任务分布语义入典，未来若 player_aid 确认独立模板，是否补 `rulebook_refs` 交叉引用（不影响 keep-hash）。

---

<!-- 来源：docs/reviews/cove-t62u-merged-into-2026-12-03.md -->

## Cove 07 夹 t62u（17 枚）named `merged_into` 审阅

状态：**2026-12-03 词典刀**（基线 `origin/cove` @ `b523cfaf`）。**先不合入** `origin/cove` 与 `origin/main`；不叠 #867–#886、#873、#883、#884。

依据：Kyries 2026-12-03 10:58（Asia/Shanghai）原话「07 用 named merged_into 的方式」。取代 t62u 入库时的旧决定（只拷 key、不写 `merged_into`、点名 hash 只作模板）。清单对照：`LANDING-t62u-slim-17.json`（附件，仅作枚举与模板 hash 核对）。

### 改动范围

| 范围                                           | 处理                                                               |
| ---------------------------------------------- | ------------------------------------------------------------------ |
| `print-icon-additions.json` rank **1212–1228** | 15 枚补 `merged_into=` notes；**F56** 改 `key=wound`；**E44** 不变 |
| `icon-semantics-v1.json`                       | 仅 **F56** alias 从 `life` 迁至 `wound`（与词典 key 对齐）         |
| `print-icon-index.json`                        | 仅 **F56** 标签从 `life` 迁至 `wound`                              |
| 执行层 / raw / normalized / #876               | **未改**                                                           |
| `docs/rulings.md`                              | **未改**                                                           |
| 02 夹待决（F6/F26/F13/F35/F50 等）             | **未动**                                                           |

### 口径

- **copy-key keep-hash**：保留各自 `iconId`；`key` 与 rank 不变（F56 例外）；`notes` 写 `merged_into=<Kyries 点名目标>`；不指纹合并、不替换 hash。
- **E44** `d6782c39ad`：维持独立 `life` 词条，无并目标，无 `merged_into`。
- **F56** `8af845ad07`：伤口；左侧「10」表示造成 10 点 wound token（运行时 #876 不写，仅词典）。`merged_into=163b31751a`（Core p.27 / player aid Wound）；与既有 Cove `4d5b975539→163b31751a` 同目标，未改 `4d5b975539` 行。

### 验证

```bash
pnpm vitest packages/data/tests/shared/dictionary/cove-t62u-merged-into-2026-12-03.test.ts
pnpm vitest packages/data/tests/shared/dictionary/semantics.test.ts
```

（PR 说明记录实际退出码。）
