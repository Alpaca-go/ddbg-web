# Cove 印刷图标补充映射（2026-11-28）

依据 Kyries 2026-11-28 确认的 [`docs/handoffs/cove-icon-decisions-confirmed-2026-11-28.json`](../../docs/handoffs/cove-icon-decisions-confirmed-2026-11-28.json)。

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

依据 Kyries 2026-11-29 已填审阈稿与 [`docs/handoffs/cove-icon-decisions-confirmed-2026-11-29.json`](../../docs/handoffs/cove-icon-decisions-confirmed-2026-11-29.json)。叠在 #826（rank 984–1081）之后追加 **16** 条，rank **1082–1097**；`source` = `kyries_approved_proposal_2026-11-29`。

| 类型                                         | 条数 |
| -------------------------------------------- | ---- |
| 保留指纹、并入已有 key（SPECIAL / 等级徽）   | 8    |
| 空房间 canonical（A3）                       | 1    |
| 重叠/角标 remap（`merged_into`，不新建 key） | 5    |
| 任务底栏 room_type（A1/A2，10:53）           | 2    |
| **未写入**（B3 / B5）                        | 2    |

重建脚本：`node tools/pipeline/scripts/build-cove-print-icon-additions-2026-11-29.mjs`（需已存在 #826 additions）。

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

权威交接：[`docs/handoffs/cove-icon-decisions-confirmed-2026-11-29-t59u.json`](../../docs/handoffs/cove-icon-decisions-confirmed-2026-11-29-t59u.json)。

重建脚本：`node tools/pipeline/scripts/build-cove-print-icon-additions-2026-11-29-t59u.mjs`（需已存在 #846 additions；`occurrence_stats` 由仓库内 `packages/data/extract` 全量扫描写入 handoff）。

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
