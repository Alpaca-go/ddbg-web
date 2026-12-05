# Cove II／III 地点怪物牌堆接线审阅

**日期**：2026-12-01  
**分支**：`cursor/cove-ii-iii-monster-deck-1438`  
**基线**：`origin/cove` @ `b523cfaf3421b9c665a7f7ed9cf06258739be1a9`

## 本刀做了什么

- **数据层**：`buildCoveHigherMonsterInstances` / `buildCoveHigherLocationDecks`（`packages/data/src/cove/monsters/monster-pool.ts`、`location-decks.ts`）从已提交的 `monster_medium_higher.json` / `monster_large_higher.json` 登记 II／III 当地实体 + 同级通用怪物实例；包未选 `cove` 时拒绝。
- **引擎层**：`rebuildLocationQuestDecks(sources, "cove", 2|3, packs)` 与 Weald 高等级同构（`coveSourceVersion: higher-v1`、`coveMonsterLevel`）；出征战斗目录占位 `buildCoveHigherEmbarkMonsterCatalog`；怪物池 `createCoveHigherMonsterPoolState`。
- **I 级回归**：`buildCoveLevelOneLocationDecks` 与既有 Cove I `rebuildLocationQuestDecks` 行为不变。

## 每级牌堆构成（张数与来源）

| 等级 | 通用怪物实例                                  | 当地怪物实体                                                                             | 奇物                   | 房间     |
| ---- | --------------------------------------------- | ---------------------------------------------------------------------------------------- | ---------------------- | -------- |
| I    | 31（core `monster_pool.json` level=1 common） | 17（`monster_medium.json` p001–p017）                                                    | 24（core 8 + cove 16） | 9 普通房 |
| II   | 7（Ghoul×1 + Gargoyle×3 + Rattler×3）         | 2：`monster-deck:cove:p018`→`monster_large:cove:p001`、`p019`→`p002`（Uca Major 参考卡） | 同 I                   | 同 I     |
| III  | 7（Brigand Raider×3 + Hunter×3 + Adder×1）    | 3：`monster-deck:cove:p020–p022` → `monster_medium:cove:p020`（Squiffy Ghast，Back）     | 同 I                   | 同 I     |

全部当地实体 `combatReady: false`（Q-186 未开放战斗运行时）。

## 故意未做

- 不合入 `origin/cove` / `origin/main`；不接 #868 任务登记与 QuestMap 开图；不改动 Stygian／dungeon-battle 选板（#867）。
- Boss、召唤物、SPECIAL 运行时、`geometryVerified`、战役周 hook、Q-186 Curio 战斗效果。
- 不把 `combatReady` 改为 true；不写 hash `be78e95113` / `584507e207`。

## 待确认项

- **Q-186 延展**：Uca Major 任务文案语义（审阅稿 [cove-monsters-ii-iii-review-2026-11-28.md](./cove-monsters-ii-iii-review-2026-11-28.md)）仍待 Kyries；本刀仅按非 Boss 普通大型接牌堆。
- II 级两张 Uca Major **大型战斗卡**与 medium p18–p19 参考的 token 色对应关系按 copy_variants 页序固定映射 p001/p002，若印刷裁定另有配对需更正映射。

## 验证

```bash
pnpm exec vitest run packages/data/tests/cove/location-decks.test.ts packages/data/tests/cove/monsters/higher-monster-pool.test.ts packages/data/tests/cove/monsters/monster-pool.test.ts packages/engine/tests/cove/cove-higher-location-decks.test.ts packages/engine/tests/cove/cove-i-embark-map.test.ts packages/engine/tests/shared/core/content-packs.test.ts
pnpm exec tsc -p packages/data
pnpm exec tsc -p packages/engine
```
