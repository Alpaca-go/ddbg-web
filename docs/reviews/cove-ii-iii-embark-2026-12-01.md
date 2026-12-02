# Cove II/III 任务出征与包隔离审阅

状态：**2026-12-02 任务堆收口**（PR #868）。十张 II/III 已登记 `basicQuests`／`FORMAL_COVE_HIGHER_TASK_QUEST_IDS`；村庄 II/III 分堆抽选、`formalCoveProductionEmbarkAllowed`、底栏满 8 的五张可正式出征；I→II 预览同步弃置 Cove I 级堆。

依据：简报 `cove-ii-iii-embark-brief`；印刷 `DD_EN_COVE_CARDS_70_120_quests_FRONT.pdf`；Kyries 2026-11-29 底栏裁定（`docs/handoffs/cove-icon-decisions-confirmed-2026-11-29.json`）。

## 包隔离（沿用 I 级 #863）

- 未选 `cove` 包：`FORMAL_COVE_HIGHER_TASK_QUEST_IDS` 不进 `sandboxEmbarkQuestsForPacks`；`formalCoveProductionEmbarkAllowed` 为假。
- 选了 `cove`：十张列入沙盒出征列表；`questsForCampaignLevel` / `questsForContentPacks` 仍排除 Cove（与 Weald 相同，不进混合战役池）。
- 村庄多地分堆：`questIdsForLocationDeck("cove", 2|3, …)` 分别为 p006–p010、p011–p015。

## 底栏 token 与开图

| 任务                         | 底栏合计 | 可开图 | 说明                                         |
| ---------------------------- | -------- | ------ | -------------------------------------------- |
| p008、p009、p013、p014、p015 | 8        | 是     | 已裁定 hash 展开至 `quest_cards_higher.json` |
| p006、p007、p010、p011、p012 | &lt;8    | 否     | 含待确认 `be78e95113`（lair），未写入 counts |
| p010                         | 7        | 否     | 同上                                         |

**故意未写入**：`be78e95113`、`584507e207`。未翻 `geometryVerified`、未接 SPECIAL 运行时、Cove II/III 仍用 I 级怪物牌堆与九张核准房间。

## 验证

- `pnpm typecheck`
- Vitest：`packages/engine/tests/cove/cove-ii-iii-embark-map.test.ts`、`cove-i-embark-map.test.ts`（回归）、`basic-quests.test.ts`、`hamlet-cove-location-draw.test.ts`、`packages/data/tests/cove/quests/quest-cards-higher.build.test.ts`

## 未做

Stygian 正式入口（R-274）、Boss 运行时、战役周 hook、Warrens/英雄/PvP、hash 字面量进 TS 源、#867 栈。
