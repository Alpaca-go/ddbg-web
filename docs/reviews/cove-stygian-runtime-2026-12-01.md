# Cove Stygian 房间运行时接线（2026-12-01）

状态：**九张普通房 01–09 基线 + Stygian 替换效果**已接入数据与战斗运行时；**Cove I 级正式 Stygian 出征入口**已按 Kyries 2026-12-01 23:19 接线（不写 `docs/rulings.md` R-274；R-274 落盘仍待 Kyries）。II/III 正式出征（Stygian **#882**；Standard/Radiant 与开图 **#868**）**不在本 PR**。

## 01–09 效果核对（续刀前）

- 08 Push：等距合法邻接 **种子随机**；满员/无邻接截断、姿态轨照常（R-020/R-021）。
- 09 Echo：**任意来源**治疗/增益镜像 + Stygian +1 压力（镜像后结算）。
- 本续刀**未改**效果实现；`packages/engine/tests/cove/rooms/` 回归通过即视为与已拍板口径一致。

## 本刀已接

| 项目           | 说明                                                                                                                                                                                                                                               |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 数据           | `room-effect-catalog.ts` / `stygian_rooms.json`：01–09 `runtimeReady: true`                                                                                                                                                                        |
| 区域           | `applyCoveRoomEffectToAreas` + `applyCoveBattleSetup`（`coveMechanics` overlay）                                                                                                                                                                   |
| 01–09 效果     | 见上；Stygian 差值经 `readActiveCoveStygianRoom`                                                                                                                                                                                                   |
| 08 Push        | `resolveShuffle` + `battle.rngCursor` 随机落点（Kyries 2026-12-01 拍板）                                                                                                                                                                           |
| dungeon-battle | `selectCoveRoomTile` → `applyCoveBattleSetup`；**`geometryVerified` 闸门未翻**                                                                                                                                                                     |
| **正式入口**   | `formalCoveStygianProductionEmbarkAllowed`（I 级 `quest:cove:p001`–`p005`）；`createCampaignQuest` / `sandboxExpeditionEmbarkBlockReason` / 村庄任务抽选与 Weald 同形态；牌堆仍用标准 `room:cove:01–09`，运行时替换 Stygian；Boss 10–12 **不**替换 |
| 测试           | `stygian-formal-entry.test.ts`、`room-effects.test.ts`、`dungeon-battle-setup.test.ts` 等                                                                                                                                                          |

## 待确认 / 故意未接

| 项                   | 说明                                                                                                       |
| -------------------- | ---------------------------------------------------------------------------------------------------------- |
| **II/III Cove 出征** | Stygian 闸门见草稿 **#882**；Standard/Radiant、任务登记与 hamlet 开图见 **#868**                           |
| **R-274 落盘**       | 规则书条文更新仍等 Kyries；审阅稿仅记工程授权时间                                                          |
| 生产数据             | 不翻 `usable` / `geometryVerified` / `runtimeReady`；`coveMechanics` 仍受 `coveBattleCreationEnabled` 约束 |
| 其他                 | Boss 迫近威胁池独立 PR；英雄/PvP；合入 `origin/cove`                                                       |

## 验证

```bash
pnpm typecheck
pnpm exec vitest run packages/engine/tests/cove/stygian-formal-entry.test.ts packages/engine/tests/cove/ packages/engine/tests/weald/rooms/stygian-room-effects.test.ts packages/engine/tests/weald/stygian-formal-entry.test.ts
```
