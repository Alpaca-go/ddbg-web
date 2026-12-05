# Cove 词典：Kyries 2026-12-03 点名 13 枚

日期：2026-12-03  
基线：`origin/cove` @ `b523cfaf3421b9c665a7f7ed9cf06258739be1a9`（tip rank 1231）  
范围：仅 `print-icon-additions.json` rank **1232–1244**；**先不合入** `origin/cove` 与 `origin/main`。

权威语义：Kyries 2026-12-03 Cove 审阅 README（`Cove-未审图标-2026-12-03`）；`LANDING-t62u-pending62-review.json` 仅作清单编号对照。E31「地图灯火」、F90「PROT」、I40「不建议入库」等旧审口径**作废**。

## 为何不写 `merged_into`

Kyries 对本批只点名气 semantic **key**，未逐枚指定 canonical `merged_into` 目标 hash。同类 Cove 批次（t59u / t62u / t66u）惯例为：

- 保留 Cove 印刷 **iconId**（copy-key keep-hash）；
- 语义字段从已确认模板 **拷贝** `key` / `kind` / `group` / `meaning_*`；
- 在 `notes` 用 **「不并入指纹：<模板 hash>」** 记录目视近邻，**不**写 `merged_into=`。

规则书亦已声明：F6 / F26 不与其它 life 条目合并；I40 不硬挂 `occupancy_pips_with_high_ground`。本刀遵循同一口径。

## 写入清单（13）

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

## 刻意未动

- F35 / F51 / F103（已在 tip rank 1229–1231）
- 夹 03 skill_art、残裁边框、#876 运行时、raw 印刷源、`docs/rulings.md`
- 与 #883 / #887 的 rank 1232 冲突：合入前须由人工错开 rank（本 PR 不改其它草稿）

## 验证

```bash
node tools/pipeline/scripts/build-print-icon-index.mjs
node tools/pipeline/scripts/build-icon-semantics.mjs
pnpm exec vitest run packages/data/tests/shared/dictionary/cove-kyries-2026-12-03-icons.test.ts packages/data/tests/shared/dictionary/semantics.test.ts
```
