# Cove SPECIAL / setAside 运行时接线审阅（2026-12-01）

基线：`origin/cove` @ `b523cfaf3421b9c665a7f7ed9cf06258739be1a9`。草稿 **PR #872**（`cursor/cove-special-setaside-runtime-918e`），**先不合入**。

## 印刷收口（2026-12-01 续）

| 项 | 调整 |
| --- | --- |
| p005 净化 | **不花行动**，只弃 Potion；红星格 `room:cove:01→B`、`room:cove:09→D`（非整卡） |
| p015 回村 | 新增 **暂不处理**；第四怪癖仍 R26 永久死亡；`hamlet-quirk` 在 `taintedTrinkets` 阶段由 `chooseCoveTaintedPurifyQuirk` 接续，结束后 `convertResolve` |
| p015 红星 | `room:cove:05→A/B`；01/09 同上 |
| p014 搜寻 | 去掉每间只能搜一次；绿星 `room:cove:07→B/D/I/K`；d10 真结算 1–3 双倍金币、4–8 idol/自选补给、9–10 陷阱 3×DL；**每沉船 1 idol** |

待确认：`geometryVerified` 仍为 false，红星/绿星依赖 `printedSpecialAreas` 任务层映射，未改板块数据。

## 本轮接上（行动结算）

| 任务 | 行为 | 引擎入口 | XP（印刷） |
| --- | --- | --- | --- |
| p001 Test the Waters | 目标房 Area A 花 **2 行动**取样；`coveSampleWoundCount` 任务卡伤口 ≤6 | `gatherCoveWaterSample` / `readCoveSampleAction` | 1 XP / **2 samples**（`roomsPerXp: 2`，`coveTestTheWatersQuestSummarySchema`） |
| p005 Purify the Eldritch Signs | 开局任意补给可翻 **Potion**（瓶形 `dfb88662b8` 语义）；目标房红星区每场一次弃 Potion 净化 | `covePurifyProvisionFlip` + `purifyCoveEldritchSign` | 1 XP / Eldritch Sign purified |
| p014 The Shipwrecks | Old Storage 绿星 B/D/I/K；**1 行动** + d10 全额表；可重复搜寻；每沉船 1 idol | `coveShipwreckSearch` + `chooseCoveShipwreckProvision` | 1 XP / Per Idol found |
| p015 Tainted Trinkets | 出征随机 3 级 tainted 饰品（满员则待选标污）；红星区 1 行动 cleanse；回村可选 2 负面怪癖留下或洗回 | `assignCoveTaintedTrinketsOnEmbark`、`cleanseCoveTaintedTrinket`、回村 `cove-tainted-return` | 1 XP / Cleansed Trinket；`restPoints: null` 不变 |

任务层区域标记：`cove-quest-area-markers.ts`（不翻 `geometryVerified`）。战斗创建时叠加 marker（`dungeon-battle.ts`）。

## 首刀摘要（setAside / 旁置）

| 区域 | 文件 |
| --- | --- |
| II/III 底栏 counts | `packages/data/normalized/extension/cove/quest_cards_higher.json` |
| 15 张任务 SPECIAL 元数据 | `packages/data/src/core/quests/basic-quests.ts`、`runtime-quest-flags.ts` |
| setAside / 抽怪 / 腐蚀登记 | `packages/engine/src/cove/quests/*` 与 `dungeon-objective` 等 |

## 仍 hold（未改）

- p009「只抽 Cove 怪」未强制抽出；Unclean Waters 腐蚀未接入击杀链；p010/p013 未签字 hash；p003 补到 4 张；p009/p013 遭遇后消耗等已记录缺口。
- 未签字 hash、未核准奇物效果、Boss/Stygian 正式出征、全板块 `geometryVerified`、Q-60 奇物 DSL、p001–p015 **UI 行动按钮**（引擎 `read*Action` 已导出逻辑，web 未接）。
- `packages/engine/tests/cove/mechanics.test.ts` 基线类型问题、CI flake、全仓 Prettier。

## 测试

```bash
pnpm exec vitest run packages/engine/tests/cove/quests/cove-special-setaside.test.ts
pnpm exec vitest run packages/engine/tests/cove/quests/cove-special-actions.test.ts
```

## 规则依据

Kyries 2026-12-01 裁定；核心规则书第 12（Potion）、第 18（搜寻 d10）、第 26（饰品/怪癖）；印刷对照 `cove-special-setaside-print-2026-12-01.md` 与 p001/p005/p014/p015 卡面。