# Cove B4/B6 灰色数量角标词典并入审阅（2026-12-03）

## 依据

- Kyries **2026-12-03**（Asia/Shanghai）在「Cove 扩展」群点名：**「B4B6确定并入 a2e7f1dd7b」**。
- 语义此前已确认：`afe6664db9`（清单 B4）、`e473d2b695`（清单 B6）均为任务底栏**房间数量灰色角标**，不是分布 `kind`；不新建独立角标词条（对齐 **R-240** / **R-249**）。
- 入库口径：项目既有 **copy-key keep-hash / `merged_into=`**（notes）；保留 Cove 印刷指纹，语义并入已有数量角标 `a2e7f1dd7b`（`decor` / `printIcon("decor", 262)`）。
- #873 代批稿曾把 B4/B6 与陷阱房模板混写；**代批≠点名**。本 PR 不 cherry-pick #873，仅对 `quest_cards_higher.json` 做 `WRITE_NORMALIZED=1` 与现行构建器对齐（p10/p13 `source` 待确认列表去掉 B4/B6）。

## 本次改动

| 文件                                                                   | 说明                                                                                                        |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `packages/data/dictionary/print-icon-additions.json`                   | rank 1094/1095 更新 notes（2026-12-03 点名、非分布 kind、`merged_into=a2e7f1dd7b`）                         |
| `packages/data/src/cove/quests/quest-cards.parse.ts`                   | 注释补充 B4/B6 点名；数量角标仍经 `printIcon("decor", 1094\|1095)`，**不**写入底栏 kind 计数                |
| `packages/data/normalized/extension/cove/quest_cards_higher.json`      | `WRITE_NORMALIZED=1` 重建：p10/p13 `source` 待确认列表去掉 B4/B6；**不**将 B4/B6 写入 `distribution.counts` |
| `packages/data/tests/cove/dictionary/cove-b4b6-quantity-badge.test.ts` | 词典与 `distributionSource` 闸门                                                                            |

## 故意未做

- 未改 `docs/rulings.md`，未落盘新 R 编号。
- 未改 `5281dfacce` / `1154a8a4d4` / `be78e95113` / `584507e207` / `af3ce426ec` 相关裁定与数据。
- 未将 B4/B6 登记为任务底栏 `kind` 或扩容 `COVE_QUEST_TOKEN_HASH`。
- 未动 geometry / runtime / Siren / Boss / Curio / Warrens / 英雄 / PvP。
- **先不合入** `origin/cove` 或 `origin/main`（草稿 PR）。

## 验证

```bash
pnpm exec vitest run packages/data/tests/cove/dictionary/cove-b4b6-quantity-badge.test.ts
pnpm exec vitest run packages/data/tests/cove/quests/quest-cards-higher.build.test.ts
pnpm exec vitest run packages/data/tests/cove/quests/quest-cards.build.test.ts
```

## 待确认

- `7608a63135`、`2140042d06`、`be78e95113` 等待 Kyries 后续点名后再写入底栏 kind 映射（本 PR 不动）。
