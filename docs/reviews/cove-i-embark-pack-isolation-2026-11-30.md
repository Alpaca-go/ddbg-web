# Cove I 级任务出征与内容包隔离审阅

状态：**2026-11-30 出征接线刀**（叠 #832 目录头 `9ae8c5a5`）。仅 I 级五张普通任务接入现有出征与包隔离；未合入怪物战斗（#828）、板块（#845）、II/III（#834）等栈。

依据：Cove 规则书 E1（各地点独立任务堆、抽 2 选 1）；沿用 Weald 已落地的 `hamlet-location-quest-draw`／`questsForCampaignLevel` 闸门／`sandboxEmbarkQuestsForPacks`（R-272 正式生产路径）。

## 启用／关闭 Cove 包时的行为

| 场景                      | 村庄 I 级 `questsForCampaignLevel` / `questsForContentPacks` | 沙盒出征列表 `sandboxEmbarkQuestsForPacks` | 村庄回村再出征 `offerNextQuest`                                         |
| ------------------------- | ------------------------------------------------------------ | ------------------------------------------ | ----------------------------------------------------------------------- |
| 仅 `core`                 | 不含 `quest:cove:p001–p005`                                  | 不含 Cove 五张                             | 单池混洗（与改前一致），不含 Cove                                       |
| `core` + `cove`           | **仍不含** Cove（与 Weald 相同：扩展地点不进混合战役池）     | **追加** p001–p005                         | 启用多地分堆：遗迹堆 + Cove 堆；可选「Cove 抽 2」「遗迹与 Cove 各 1」等 |
| `core` + `weald` + `cove` | 仍不含扩展地点                                               | 追加 Weald 与 Cove I 级                    | 三地分堆；保留原「遗迹与 Weald 各 1」ID，新增 Cove 及跨地点拆堆选项     |

`expeditionLocationEmbarkBlockReason` 对 `expeditionRegion: cove` 默认拒绝；勾选 Cove 包且任务在 `SANDBOX_COVE_EMBARK_QUEST_IDS` 时由 `formalCoveProductionEmbarkAllowed`／`sandboxExpeditionEmbarkBlockReason` 放行（与 Weald p001–p005 同模式）。

## 沿用管线（未重写）

- **数据**：`basicQuests` 登记五张；印刷面来自 `normalized/extension/cove/quest_cards.json`；`distribution.counts` 仍为目录刀已裁定 hash（未发明底栏新 kind）。
- **包**：`cardContentPack` → `cove`；`questsForCampaignLevel` 排除 `expeditionRegion === "cove"`。
- **村庄抽牌**：`packages/engine/src/shared/hamlet/hamlet-location-quest-draw.ts` 扩展 `cove` 堆与抽法选项；`hamlet-embark.ts` 汇总遗迹／Weald／Cove 剩余。
- **沙盒 UI**：`sandboxEmbarkQuestsForPacks`（`apps/web/src/dungeon-sandbox/quest-setup/dungeon-quest.tsx`）。
- **QuestMap**：`questMapLayoutMatchesExpedition` 对 Cove 与 Weald 相同（八槽核心 QuestMap，R-250 类比）。

## 明确未做

- Cove 怪物牌堆、奇物地点池、`nextExpeditionLocationDecks`／`rebuildLocationQuestDecks` 的 Cove 分支（#828 未合入）。
- Cove 房间出征切换（`expedition-room-catalog` 仍为 ruins/weald）；Hamlet `chooseNextQuest` 选 Cove 任务会因 **印刷底栏未完整展开**（token 总数 &lt; 8）在地图校验处拒绝——本刀仅验证抽牌与闸门，不宣称可打完一整局 Cove。
- 任务 SPECIAL 运行时、setAside、Uca Major、腐蚀击杀惩罚、II/III、Boss、Stygian、零容量、板块几何、词典 additions、PvP、英雄包逻辑。
- 未改 `print-icon-additions` 或裁定待确认 hash（见 #832 审阅稿）。

## 验证

- `pnpm typecheck`、`pnpm lint`
- Vitest：`packages/engine/tests/cove/basic-quests.test.ts`、`hamlet-cove-location-draw.test.ts`；`packages/data/tests/cove/quests/quest-cards.build.test.ts`；既有 `hamlet-weald-location-draw.test.ts`、`content-packs.test.ts`（Weald 路径不变）
