# Cove Stygian 房间运行时接线（2026-12-01）

状态：**九张普通房 01–09 基线 + Stygian 替换效果**已接入数据与战斗运行时；**Cove I–III 正式 Stygian 出征闸门**已按 Kyries 2026-12-01 23:19（I 级）与 **2026-12-02**（II/III `quest:cove:p006`–`p015`）接线（不写 `docs/rulings.md` R-274；R-274 落盘仍待 Kyries）。

## 01–09 效果核对（续刀前）

- 08 Push：等距合法邻接 **种子随机**；满员/无邻接截断、姿态轨照常（R-020/R-021）。
- 09 Echo：**任意来源**治疗/增益镜像 + Stygian +1 压力（镜像后结算）。
- 本续刀**未改**效果实现；`packages/engine/tests/cove/rooms/` 回归通过即视为与已拍板口径一致。

## 本刀已接

| 项目 | 说明 |
| ---- | ---- |
| 数据 | `room-effect-catalog.ts` / `stygian_rooms.json`：01–09 `runtimeReady: true` |
| 区域 | `applyCoveRoomEffectToAreas` + `applyCoveBattleSetup`（`coveMechanics` overlay） |
| 01–09 效果 | 见上；Stygian 差值经 `readActiveCoveStygianRoom` |
| 08 Push | `resolveShuffle` + `battle.rngCursor` 随机落点（Kyries 2026-12-01 拍板） |
| dungeon-battle | `selectCoveRoomTile` → `applyCoveBattleSetup`；**`geometryVerified` 闸门未翻** |
| **正式入口** | `formalCoveStygianProductionEmbarkAllowed`（I 级 `p001`–`p005` + II/III `p006`–`p015`，须 `core`+`cove`）；`sandboxExpeditionEmbarkBlockReason` 与 I 级同形态；`createCampaignQuest` 在 II/III 任务入 `basicQuests` 前仍会因未登记任务失败（见 #868）；牌堆仍用标准 `room:cove:01–09`，运行时替换 Stygian；Boss 10–12 **不**替换 |
| 测试 | `stygian-formal-entry.test.ts`、`room-effects.test.ts`、`dungeon-battle-setup.test.ts` 等 |

## 待确认 / 故意未接

| 项 | 说明 |
| --- | --- |
| **II/III 底栏开图 / 任务登记** | 正式闸门已开；完整分布、`basicQuests` 与 hamlet 底栏仍依赖未合入的 **#868**（本分支不发明代币） |
| **R-274 落盘** | 规则书条文更新仍等 Kyries；审阅稿仅记工程授权时间 |
| 生产数据 | 不翻 `usable` / `geometryVerified` / `runtimeReady`；`coveMechanics` 仍受 `coveBattleCreationEnabled` 约束 |
| 其他 | Boss 迫近威胁池独立 PR；英雄/PvP；合入 `origin/cove` |

## 验证

```bash
pnpm typecheck
pnpm exec vitest run packages/engine/tests/cove/stygian-formal-entry.test.ts packages/engine/tests/cove/ packages/engine/tests/weald/rooms/stygian-room-effects.test.ts packages/engine/tests/weald/stygian-formal-entry.test.ts
```