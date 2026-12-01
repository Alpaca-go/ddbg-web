# Cove Stygian 房间运行时接线（2026-12-01）

状态：**九张普通房 01–09 基线 + Stygian 替换效果**已接入数据目录与引擎战斗挂钩；**未**开放 Cove Stygian 正式战役出征入口。

## 本刀已接

| 项目 | 说明 |
| ---- | ---- |
| 数据 | `packages/data/src/cove/rooms/room-effect-catalog.ts`：普通 / Stygian 结构化 `reviewedEffect`（`runtimeReady: true`） |
| 数据 | `stygian-rooms.ts` / `stygian-rooms.build.ts` / `normalized/extension/cove/stygian_rooms.json` 九卡带效果 |
| 引擎 | `readActiveCoveStygianRoom` + `readActiveCoveRoomEffect`：full Stygian 替换优先，否则普通房 |
| 区域 | `applyCoveRoomEffectBattleAreas` + `applyCoveBattleSetup`：在 `coveMechanics` 下叠加 01–09 特殊区（代码 overlay，不翻 `geometryVerified`） |
| 战斗 | 01 Circle of Protection（Protection 同步、星区不能离开）；02 Deep Pool（跳过首行动、Stygian +1 压力）；06 Sharp Stones（伤害 / 流血 / 凋零拆分、Stygian /DL 与 2t 流血） |
| 统一入口 | `readActiveStygianRoom` 仍回退 Cove；Weald 路径未改 |
| 测试 | `packages/engine/tests/cove/rooms/room-effects.test.ts`：九房区域 + 关键普通 / Stygian 差异 |

## 本刀故意未接

- Cove 地点 Stygian **正式出征**、Boss +1 Crit 生产路径。
- 房间 03 Stash、04 Unearth、05 偶像互动、06 Hideout 行动、07 搜索表、08 Sea Rites 完整 push/治疗、09 Echo 镜像治疗增益（仅数据与区域标记就绪）。
- 普通房 `dungeon-battle` 全自动选 Cove 板块（多数 tile 仍 `usable: false`）。
- 英雄、PvP、Boss 10–12 战斗运行时。

## 待确认

| 编号 | 内容 |
| ---- | ---- |
| 待确认 | 05 Blessed Idol Stygian「花费 1 行动」命令入口与正面怪癖池接线。 |
| 待确认 | 07 Old Storage 掷骰表与 Trap 流血 `/Dungeon Level` 在战斗外的房间交互命令。 |
| 待确认 | 08 Rite of the Deep 的英雄 push 2 与怪物治疗区 A 的精确落点（`<<` 语义）。 |
| 待确认 | 09 Echo 对「治疗和增益」镜像到怪物的钩子范围（技能 / 补给 / 房间效果）。 |
| 待确认 | Cove Stygian 出征是否与 Weald 同路径开放（本刀不声明战役已开放）。 |

## 验证

- `pnpm typecheck`
- `pnpm exec vitest run packages/engine/tests/cove/rooms/room-effects.test.ts packages/engine/tests/cove/rooms/stygian-room-effects.test.ts packages/engine/tests/weald/rooms/stygian-room-effects.test.ts`