# Cove SPECIAL / setAside 运行时接线审阅（2026-12-01）

基线：`origin/cove` @ `b523cfaf3421b9c665a7f7ed9cf06258739be1a9`。草稿 **PR #872**（`cursor/cove-special-setaside-runtime-918e`），**先不合入**。

## 本轮收口（brief 四项）

| 项 | 行为 |
| --- | --- |
| p015 回村 | 污染饰品全部处理完（含「暂不处理」、净化怪癖替换）后 `command.ts` 接 `convertResolve`，不再只改 `phase: "converting"` |
| p009 / p013 抽怪 | `prepareCoveForcedMonsterDeployment` 在仅 `coveObjectiveCoveMonstersOnly`、无强制名单时仍走 Cove 地点牌堆填满四格；p013 先 Squiffy 再只抽 Cove |
| p003 / p008 容量 | 强制怪后按 `spawnMonsters` 填满四**格**（R16–17），p008 仍只再抽 1 张；p003 不再 `4 - forced.length` |
| Unclean Waters | `recordEncounterSkill` 击杀链调用 `applyCoveUncleanWatersHeroKills`：仅击杀者、blight `amount:1` × 卡面层数、hash 分键 |

## 印刷收口（此前已合入本 PR）

| 项 | 调整 |
| --- | --- |
| p005 净化 | **不花行动**，只弃 Potion；红星格 `room:cove:01→B`、`room:cove:09→D` |
| p015 回村 | **暂不处理**；第四怪癖 R26 永久死亡 |
| p014 搜寻 | 可重复搜寻；绿星 `room:cove:07→B/D/I/K`；1–3 为 R-047 再掷 d10×2（**未改**） |

## 行动结算（p001 / p005 / p014 / p015）

见上轮审阅表；`cove-quest-area-markers.ts` + `dungeon-battle.ts` 区域标记。

## 首刀摘要（setAside / 旁置）

`packages/data` SPECIAL 元数据、`packages/engine/src/cove/quests/*`、`dungeon-objective` 旁置／secured 登记。

## 仍 hold

- p010/p011 负面奇物整卡结算（Q-60；不接 DSL 路径）
- p009/p013 遭遇后房间消耗／`coveSecuredRoomCardIds`
- 未签字 hash（`e473d2b695` 等）；`geometryVerified`
- Boss/Stygian 正式出征；p001–p015 web `read*Action` UI
- `packages/engine/tests/cove/mechanics.test.ts` 基线类型；全仓 Prettier 片状失败

## 测试

```bash
pnpm exec vitest run packages/engine/tests/cove/quests/
```

含：`cove-special-setaside`、`cove-special-actions`、`cove-forced-monsters`、`cove-unclean-waters`、`cove-tainted-return-convert`。

## 规则依据

核心第 16–17（部署容量）、第 18（p014 金币 R-047）、第 26（饰品怪癖）；Cove Unclean 卡面「击杀者」；Kyries 2026-12-01 brief。