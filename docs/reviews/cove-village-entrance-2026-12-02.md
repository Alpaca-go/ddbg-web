# Cove 正式村庄入口（草稿）

**状态**：草稿 PR，**先不合入**；**未修改** `docs/rulings.md`；运行时能力按补充规则接线，**不落盘**正式 R- 编号。

**基线**：`origin/cove` @ `b523cfaf3421b9c665a7f7ed9cf06258739be1a9`。

## 做了什么

1. **开局地点 Boss 池**：已选地点、该战役等级 Boss 描述卡洗入**同一堆**再抽迫近威胁；勾选 **Cove** 时纳入 **Siren / Shambler / Drowned Crew**（**Uca Major 不计入 Boss**）。沙盒 UI 文案与 **#874**（`2d81950a`）对齐。未选 Cove 时池与行为与改前一致。
   - **II／III**：仅核心+Cove 时不要求 `wealdHigherBosses`；升幕 `drawImminentThreatAfterActAdvance` 与 `locationThreatPool` 按 `contentPacks` 判断。Weald II／III 仍须 `wealdHigherBosses`。
2. **村庄任务抽选**：沿用核心＋Weald 的按地点独立堆、先选抽法再洗牌的流程；Cove I 级堆为 `quest:cove:p001`–`p005`（仅 `SANDBOX_COVE_EMBARK_QUEST_IDS` 已注册项）。
3. **I→II 预览弃置**：已选 Cove 时，`advanceCampaignLevel` 沙盒预览将剩余 Cove I 级普通任务记入 `discardedQuests`（与 Weald I 级同类）。
4. **出征 UI**：`ExpeditionStartActions` 在勾选 Cove 或 Weald 时启用 `locationBosses`；Weald 专属生产标记仅在勾选 Weald 时附带。
5. **引擎测试**：`cove-village-entrance.test.ts`、`hamlet-cove-location-draw.test.ts`、`threat-pool` 扩展用例。

## 没做什么

- 未改 `docs/rulings.md`、未新增正式裁定编号。
- Cove **II／III 普通任务堆**与出征图（依赖未合并草稿 **#868** 等）：`questIdsForLocationDeck("cove", 2|3)` 仍返回空，审阅时按「缺注册不入堆」处理。
- Cove 迫近威胁 **Face the Threat 脚本、升幕 II／III 抽威胁**（`wealdHigherBosses` 路径外）仍 hold；抽到 Cove 描述卡可保留未注册停点。
- Warrens、Stygian Cove 入口（**#867**）、威胁池运行时叠 **#874**、升幕全面改写 **#871** 均未 cherry-pick。
- geometryVerified / usable / runtimeReady、奇物、像素几何未动。

## 依赖未合并草稿

| 草稿 | 内容                          | 本刀关系                                     |
| ---- | ----------------------------- | -------------------------------------------- |
| #868 | Cove II／III 出征图与任务注册 | I 级已可走；高等级任务堆待注册               |
| #874 | 威胁池运行时                  | 仅开局「池里有谁」                           |
| #871 | 升幕                          | 仅复用 tip 上 Weald 同类 I 级弃置规则补 Cove |
| #867 | Stygian                       | 未改                                         |

## 验收（自测）

- `pnpm typecheck`：通过（含修正 tip 上 `mechanics.test.ts` 一处 `as unknown as GameState` 基线类型问题）。
- 本刀相关用例（38 项）全绿：`cove-village-entrance`、`hamlet-cove-location-draw`、`threat-pool`、`hamlet-weald-location-draw`、`content-packs`、`expedition-start-actions`。
- 全仓 `pnpm test`：tip 基线仍有部分失败（如 `threat-passive-runtime` Siren、`monsters.build` 逐字节基线等），**非本刀引入**；合入前须单独扫尾。

**先不合入；未改 `docs/rulings.md`。**
