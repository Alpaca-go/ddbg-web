# Cove SPECIAL / setAside 运行时接线审阅（2026-12-01）

基线：`origin/cove` @ `b523cfaf3421b9c665a7f7ed9cf06258739be1a9`。草稿 PR，**先不合入**。

## 改动摘要

| 区域 | 文件 |
| --- | --- |
| II/III 底栏 counts | `packages/data/normalized/extension/cove/quest_cards_higher.json`（`COVE_QUEST_TOKEN_HASH` 与 I 级同源裁定后重建） |
| 15 张任务 SPECIAL 元数据 | `packages/data/src/core/quests/basic-quests.ts`、`packages/data/src/cove/quests/runtime-quest-flags.ts` |
| 引擎接线 | `packages/engine/src/cove/quests/*`，`dungeon-objective.ts`、`dungeon-battle.ts`、`dungeon-curio-room.ts`、`dungeon-monsters.ts`、`quest-monster-spawn.ts`、`hamlet-location-embark.ts`、`dungeon.ts` |
| 测试 | `packages/engine/tests/cove/quests/cove-special-setaside.test.ts` |

## counts 补全（已裁定 hash）

自 I 级已写入的 `2efab15a07→objective`、`37173ff105→empty`、`2140042d06→trap`、`7608a63135→curio`、`04e53fa5cc→empty`、`af3ce426ec→dark`、`67dc216fc3→curio`、`a488fd5ff1→treasure` 同步解析 II/III 底栏。p014 等卡现为 objective×3 + empty×2 等与印刷一致（见 normalized diff）。

## 仍 hold（本刀未写）

- `be78e95113`、`584507e207` 及仍未签字的 `3ee6243549`、`e473d2b695`、`afe6664db9` 等 hash。
- p004 I 级开图仍不足 8 枚（`cove-i-embark-map` 行为保持）。
- II/III 正式开图出征（#868 范围）、Boss、Stygian、板块 `geometryVerified`、p015 饰品全流程、Q-60 未知奇物行结算、p001 样本与 p005 净化行动 UI。
- p010/p011 任务层仅登记 `coveCurioNegativeEffectsOnly` 与挂起助手，未改共享奇物 DSL。

## 规则依据

Kyries 2026-12-01 裁定 + 核心规则书 p15（紫色卷轴目标房 / set aside）、p014 印刷（房间 7、三间各 1 idol）。

## 验证

```bash
pnpm exec vitest run packages/data/tests/cove/quests/quest-cards-higher.build.test.ts
pnpm exec vitest run packages/engine/tests/cove/quests/cove-special-setaside.test.ts
pnpm exec vitest run packages/engine/tests/cove/basic-quests.test.ts packages/engine/tests/cove/cove-i-embark-map.test.ts
```