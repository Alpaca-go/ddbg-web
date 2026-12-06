# Cove 印刷图标补充映射（2026-11-28）

依据 Kyries 2026-11-28 确认的 [`docs/archive/cove-icon-decisions/cove-icon-decisions-confirmed-2026-11-28.json`](../../docs/archive/cove-icon-decisions/cove-icon-decisions-confirmed-2026-11-28.json)。

## 入库统计

| 类型                                          | 条数   |
| --------------------------------------------- | ------ |
| 并入已有语义 key（`merge_into_existing_key`） | 85     |
| 姿态轨改标后并入（`remap_then_merge`）        | 10     |
| 新建语义 key（`new_keys`）                    | 3      |
| 忽略（非图标，`b27479506b`）                  | 1      |
| **合计写入 `print-icon-additions.json`**      | **98** |

rank 984–1081；`source` 均为 `kyries_approved_proposal_2026-11-28`。

## 新语义 key

| key                                               | iconId       | 说明                                                              |
| ------------------------------------------------- | ------------ | ----------------------------------------------------------------- |
| `room_number`                                     | `be4f829eb7` | 房间编号牌，对齐 `skill_number`；不得占用 `room_type`（宝藏房间） |
| `occupancy_pips_with_high_ground`                 | `0b3b996f9c` | 白点容量 + 向上三角高地（组合命名 A_with_B）                      |
| `occupancy_pips_with_high_ground_and_area_marker` | `4d23d01af2` | 容量 + 高地 + area marker                                         |

## 「红」释义放宽（v1.8 rank 未改）

`area_marker` / `occupancy_pips_with_area_marker` 等 v1.8 条目的 `meaning_*` 文本保持不动（旧 rank 固定）。

本批起语义范围放宽：绿/橙星爆与 A/B 字母变体同样归入上述 key，不限于卡面文案中的「红色」。后续若统一改写 canonical 释义，另开 PR 处理 v1.8 文本。

## `low_ground`（仅记释义）

单独向下三角应对语义 key `low_ground`。本批无对应 hash，**不建空 key**；待后续有核准指纹时再登记。

---

# Cove 任务卡图标补充映射（2026-11-29）

依据 Kyries 2026-11-29 已填审阈稿与 [`docs/archive/cove-icon-decisions/cove-icon-decisions-confirmed-2026-11-29.json`](../../docs/archive/cove-icon-decisions/cove-icon-decisions-confirmed-2026-11-29.json)。叠在 #826（rank 984–1081）之后追加 **16** 条，rank **1082–1097**；`source` = `kyries_approved_proposal_2026-11-29`。

| 类型                                         | 条数 |
| -------------------------------------------- | ---- |
| 保留指纹、并入已有 key（SPECIAL / 等级徽）   | 8    |
| 空房间 canonical（A3）                       | 1    |
| 重叠/角标 remap（`merged_into`，不新建 key） | 5    |
| 任务底栏 room_type（A1/A2，10:53）           | 2    |
| **未写入**（B3 / B5）                        | 2    |

重建脚本（已归档，不可重放）：`node tools/pipeline/archive/2026-11/build-cove-print-icon-additions-2026-11-29.mjs`（需已存在 #826 additions）。

## A3 与 `room_type`

任务底栏 empty 语义已确认；词典无单独的 quest-empty key，本 PR 拷贝 player_aid 已确认 `room_type`（Empty Room，`d85cb831e4`）到 `37173ff105`，不并入 Weald `6f701b5f5f`。

## 2026-11-29 10:53 追加（同 PR #846）

| hash                      | rank | key         | 模板                                |
| ------------------------- | ---- | ----------- | ----------------------------------- |
| `2140042d06`（A1 陷阱房） | 1096 | `room_type` | v1.8 `973c3b8f2f`（Trap Room）      |
| `2efab15a07`（A2 目标房） | 1097 | `room_type` | v1.8 `b5e946ca1e`（Objective Room） |

不并入 Weald `e7b30e2005` / `d3a3e38ee9`；笔记无 `merged_into` 至上述 hash。

## 本 PR 刻意未写入

| 项  | hash         | 原因                                                                                         |
| --- | ------------ | -------------------------------------------------------------------------------------------- |
| B3  | `584507e207` | 重叠误检；Kyries 尚未点头 remap                                                              |
| B5  | `be78e95113` | lair room：无已确认 Lair Room `room_type` 模板（`5281dfacce` unreviewed；禁并 `1154a8a4d4`） |

---

# Cove 任务卡图标第二批（Kyries t59u，2026-11-29）

叠在 #846（rank 1082–1097）之后追加 **114** 条，rank **1098–1211**；`source` = `kyries_approved_proposal_2026-11-29`（本批口径 Kyries t59u，见 notes）。

权威交接：[`docs/archive/cove-icon-decisions/cove-icon-decisions-confirmed-2026-11-29-t59u.json`](../../docs/archive/cove-icon-decisions/cove-icon-decisions-confirmed-2026-11-29-t59u.json)。

重建脚本（已归档，不可重放）：`node tools/pipeline/archive/2026-11/build-cove-print-icon-additions-2026-11-29-t59u.mjs`（需已存在 #846 additions；`occurrence_stats` 由仓库内 `packages/data/extract` 全量扫描写入 handoff）。

## 口径（t59u）

> 反正我的意思就是hash可以有很多个，但是同类icon应该并入同一语义下

- 拷贝已有 `key`（`primary_template` 仅语义模板），保留 Cove 新 `iconId`；**不写** `merged_into`，不把指纹并进对照 hash。
- 特殊：`67dc216fc3`（B1）单独登记 `room_type`（模板 `e6bfc7f0e2`），不改动 #846 中 `7608a63135`→`67dc216fc3` remap。

## 本批刻意未写入（300 项）

| 类别                                        | 数量 | 说明           |
| ------------------------------------------- | ---- | -------------- |
| `skip_summary.pending_confirmation`         | 62   | 待 Kyries 确认 |
| `skip_summary.not_an_icon`                  | 235  | 非图标         |
| overlap E27 `8ae31b7573` / F45 `63a1a59128` | 2    | 重叠待裁定     |
| ignore K1 `b27479506b`                      | 1    | 忽略           |
| 第一批 B3 `584507e207` / B5 `be78e95113`    | —    | 仍不在此批     |

其中 **28** 条在 handoff 中 `occurrences=0`（仓库尚无 Cove quest 等 raw 命中）；笔记已注明。

**未改执行层**；先不合入。

---

# Cove 07 夹 t62u named `merged_into`（Kyries 2026-12-03）

在 #850 已入库 rank **1212–1228**（17 条）上**仅改词典 notes 与 F56 语义**；不指纹合并、不改 rank / iconId（15 枚 key 不变）。

依据：Kyries 2026-12-03 10:58（Asia/Shanghai）「07 用 named merged_into 的方式」，取代 t62u 旧口径（只拷 key、不写 `merged_into`）。

| 处理                                        | 清单                                                                   |
| ------------------------------------------- | ---------------------------------------------------------------------- |
| `merged_into` in notes                      | E5/E20/E34、E13、E14、E43、E46/F11、E1/E6/E21/E10、F12、F38、F32（15） |
| 保持独立 `life`                             | E44                                                                    |
| `life` → `wound` + `merged_into=163b31751a` | F56                                                                    |

审阅：`docs/reviews/cove-icon-dictionary-reviews-2026-12.md`。

**未改执行层**；先不合入 `origin/cove` / `origin/main`。

---

# Cove 第二批未决图标（Kyries t62u，2026-11-29）

叠在 #847（rank 1098–1211）之后追加 **17** 条，rank **1212–1228**；`source` = `kyries_approved_proposal_2026-11-29`（本批口径 Kyries t62u：只拷贝 key、保留新 hash，不写 `merged_into`）。

权威交接：[`docs/archive/cove-icon-decisions/cove-icon-decisions-confirmed-2026-11-29-t62u.json`](../../docs/archive/cove-icon-decisions/cove-icon-decisions-confirmed-2026-11-29-t62u.json)。

重建脚本（已归档，不可重放）：`node tools/pipeline/archive/2026-11/build-cove-print-icon-additions-2026-11-29-t62u.mjs`（需已存在 #847 additions；`occurrence_stats` 由 `packages/data/extract` 全量扫描写入 handoff）。

## 口径（t62u）

> 只拷贝 key，保留新 hash，跟 #847 一样

- `copy_existing_key`：`primary_template` / `semantic_template_iconId` 仅语义模板，保留 Cove 新 `iconId`；**不写** `merged_into`。
- `life`（E44 / F56）：语义模板 v1.8 `9534ad5184`（无图内数字）；不并入创伤 `163b31751a` 或带数字 life。
- `occupancy_pips` E10：模板 `089f2d63e3`（4 点）；禁止并 `7adef71a76`。
- `target_effects` F32：模板 `a38154c523`；不并黄色 `b6afaa4d7b`。

## 本批刻意未写入（未决 62 中其余 45）

| 类别           | 数量 | 说明                                                                 |
| -------------- | ---- | -------------------------------------------------------------------- |
| 已核准保持分开 | 6    | I7 / I8 / I15 / I29 / I33 / I64                                      |
| 建议入库未点名 | 13   | F6、F26、F27、F35、F13、F50、F51、F112、F63、F72、F80、F103、I25     |
| 仍待确认       | 2    | E31、F90                                                             |
| 建议 skill_art | 14   | F9、F19、F20、F40、F41、F44、F46、F62、F76、F77、F78、F85、F86、F109 |
| 建议非图标     | 10   | F18、F42、F65、G23、F61、F64、I40、I51、I59、I67                     |

其中 **11** 条 `occurrences=0`（仓库尚无对应 raw 命中）；笔记已注明。

禁写 hash：`5281dfacce`、`1154a8a4d4`、`be78e95113`、`584507e207`（同前批）。

**未改执行层**；先不合入。

---

# Cove 词典 t66u/t67u（Kyries 2026-11-30）

叠在 #850（rank 1212–1228）之后追加 **3** 条，rank **1229–1231**；并更正 #847 既有行 **F7** `11005c7ecb` 的 key（`life` → `stun`，保留 hash，不写 `merged_into`）。`source` = `kyries_approved_proposal_2026-11-29`（口径同 t59u / t62u：只拷贝 key、保留新 hash）。

| 清单 | iconId     | key     | 模板（不并入指纹） |
| ---- | ---------- | ------- | ------------------ |
| F51  | 730a1c073a | debuff  | 58cd5040a4         |
| F35  | 48dba55bf2 | light   | 9ffbd6087a         |
| F103 | ec94a38a82 | shuffle | f18923574c         |
| F7†  | 11005c7ecb | stun    | 眩晕语义模板       |

† 非新增 rank，仅 key 更正。

重建：`node tools/pipeline/scripts/build-print-icon-index.mjs`、`node tools/pipeline/scripts/build-icon-semantics.mjs`。

**未落盘其余 45 枚**；禁写 `be78e95113`；**未改执行层**；先不合入。

---

# Cove 奇物 14 枚 hash（Kyries 2026-12-02）

独立草稿 PR，base `cove` @ `b523cfaf`。数据已在 2026-11-28 批次 rank **984–997**；本 PR 正式验收 copy-key keep-hash、修正 `curio:cove:p011` 誊写，并补测试与审阅。

| iconId                                   | key                 |
| ---------------------------------------- | ------------------- |
| `eebbb64c26`、`fd239b3b43`               | bleed               |
| `d05cfb9165`                             | blight              |
| `604a7d83ac`、`8585fa8523`               | debuff              |
| `011ae63e02`、`bbe8342098`               | gold                |
| `188b149a77`、`bc4c4c71d2`、`51ee2324e3` | draw_negative_quirk |
| `4fbd5890e2`、`4bfe02849b`               | draw_positive_quirk |
| `1951b03736`                             | disease             |
| `780a0a8ba6`                             | draw_trinket        |

不写 `merged_into` 字段。见 `docs/archive/cove-icon-decisions/cove-icon-decisions-confirmed-2026-12-02-curio-14-hash.json`。

**未改执行层**；先不合入。

# Cove B4/B6 灰色数量角标（Kyries 2026-12-03）

Kyries 在「Cove 扩展」群点名：**B4 `afe6664db9`、B6 `e473d2b695` 确定并入 `a2e7f1dd7b`**。rank **1094–1095** 仅更新 `notes`（2026-12-03 确认、非分布 kind、`merged_into=`）；指纹与 `decor` key 不变。见 [`docs/reviews/cove-icon-dictionary-reviews-2026-12.md`](../../docs/reviews/cove-icon-dictionary-reviews-2026-12.md)。

**未改 rulings**；**先不合入**。

# Cove 巢穴房 be78e95113（Kyries 2026-12-03）

rank **1232**；独立 `room_type`（Lair Room／巢穴房）；copy-key keep-hash。

| iconId       | key         | 说明                                                                              |
| ------------ | ----------- | --------------------------------------------------------------------------------- |
| `be78e95113` | `room_type` | Kyries 点名；任务分布 kind: lair；不并入 `5281dfacce`／`1154a8a4d4`／`2140042d06` |

同步：`COVE_QUEST_TOKEN_HASH` 写入 `lair`；Cove 任务 normalized 底栏 counts 重建（p002、p004、p006–p007、p010–p012）。

# Cove p001 Dark Room `584507e207`（Kyries 2026-12-03）

整合分支 rank **1233**（错开 #883 的 1232）。

| iconId       | key         | merged_into（notes） |
| ------------ | ----------- | -------------------- |
| `584507e207` | `room_type` | `af3ce426ec`         |

底栏：`COVE_QUEST_TOKEN_HASH` 登记 `quest:cove:p001:front:10` → `dark`；p001 分布合计 **8**。

# Cove Kyries 2026-12-03 点名（13 枚）

整合分支叠在 rank **1233** 之后追加 **13** 条，rank **1234–1246**（错开 #883/#887）。

| 类型                               | 条数   |
| ---------------------------------- | ------ |
| 拷贝已有 key（不写 `merged_into`） | 10     |
| 新建语义 key                       | 3      |
| **合计**                           | **13** |

新建 key：`monster_support`（E31）、`negative_quirk`（F90）、`high_ground`（I40）。

审阅：`docs/reviews/cove-icon-dictionary-reviews-2026-12.md`。

**F6/F72 图内数值按 #889 原样合入**（待印复核，整合分支不修正）。

**未改执行层**；**先不合入** `origin/cove` 与 `origin/main`。
