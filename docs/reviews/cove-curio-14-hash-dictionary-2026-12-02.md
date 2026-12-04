# Cove 奇物 14 枚 hash 词典落盘审阅（2026-12-02）

状态：**草稿 PR**，base `cove` @ `b523cfaf`。先不合入。

**依据**：Kyries 2026-12-02（Cove 扩展群）确认、`docs/handoffs/cove-icon-decisions-confirmed-2026-12-02-curio-14-hash.json`、既有 `docs/handoffs/cove-icon-decisions-confirmed-2026-11-28.json`（t16u–t20u 数据已写入 `print-icon-additions.json` rank 984–997）、DDBG·开发裁定（copy-key keep-hash，对照 #873）。

## 14 枚（各自 iconId，抄语义 key）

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

## 誊写修正

`curio:cove:p011`（Fish Carcass）：第 2 行 = 裸 `{icon:188b149a77}`（负面怪癖）；第 3 行 = `1 {icon:d05cfb9165} 3t`（腐蚀）。由 `buildCoveCurios` 使用 `p011:front:3/4` 源定位，不再误用 `p002` 行。

## 测试

- `packages/data/tests/cove/dictionary/cove-curio-14-hash-dictionary.test.ts`
- `packages/data/tests/cove/curios/curio.build.test.ts`（含 p011 断言）
- `packages/data/tests/shared/dictionary/semantics.test.ts`（回归）

重建：`node tools/pipeline/scripts/build-print-icon-index.mjs`（本 PR 新增 `p011` 源键）。

## 故意未做

- 未改 `docs/rulings.md`（无 R-274）
- 未翻 `geometryVerified` / 村庄战役入口 / 英雄 II·III / Warrens PvP
- 未叠 #867–#874；未改 Cove Curio 除 p011 2–3 行外的其他誊写
- 未接 Cove 奇物效果运行时（仍 Q-186 停点；仅词典 + 目录）
- 全仓 Prettier 漂移未扫

## 待确认

- 无（本批 14 枚归属 Kyries 2026-12-02 已确认）。其余未批 Cove 奇物 hash 仍 Q-186。
