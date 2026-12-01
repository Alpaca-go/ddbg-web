# Cove 四枚 hash 词典落盘审阅（2026-12-01）

状态：**草稿 PR**，base `cove`（头 `b523cfaf`）。仅本批四枚；未动 `geometryVerified`、Stygian、Boss。

**依据**：`docs/reviews/Cove图标审核已填-2026-11-29.md`（附件审阅稿）、`docs/handoffs/cove-icon-decisions-confirmed-2026-12-01-four-hash.json`、DDBG·开发 2026-12-01（Asia/Shanghai）代批。

## 落盘摘要

| 项 | hash | 处理 |
| --- | --- | --- |
| B4 | `afe6664db9` | 数量角标，并入 `decor` / `a2e7f1dd7b`（`print-icon-additions` rank 1094；底栏解析 `decor@1094`） |
| B6 | `e473d2b695` | 同上（rank 1095；`decor@1095`） |
| B3 | `584507e207` | **不入典**；`COVE_QUEST_FOOTER_OVERLAP_TO_CANONICAL` 展开为 `af3ce426ec`→dark，不进 pending |
| B5 | `be78e95113` | 新词条 rank **1232**，`room_type` / Lair Room；`COVE_QUEST_TOKEN_HASH`→`lair`；**不等于** `1154a8a4d4` |

## 执行层

- `quest_cards.json` / `quest_cards_higher.json` 经 `buildCoveLevelOneQuestCards` / `buildCoveHigherQuestCards` 重写 `distribution`（B5 计入 lair；p001 补 dark×1）。
- `cove-i-embark-map.test.ts`：p001/p002/p004 底栏满 8 枚可过 QuestMap（p004 不再因 lair 待确认被拒）。

## 测试

- `packages/data/tests/cove/dictionary/cove-hash-four-2026-12-01.test.ts`
- 既有 `quest-cards.build.test.ts`、`quest-cards-higher.build.test.ts`、`cove-i-embark-map.test.ts`

## 待确认

- **无**：本批四枚按审阅稿 + 2026-12-01 代批已无开放项。巢穴模板仍不引用 Weald `1154a8a4d4`（语义拷贝自 room_type／R-249，非 hash 合并）。