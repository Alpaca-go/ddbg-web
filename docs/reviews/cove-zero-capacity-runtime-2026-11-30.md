# Cove 零容量区域运行时（2026-11-30）

状态：**整合分支刀 3**（叠在 `cove/integration-2026-11-30`；草稿 PR #864）。

## 规则依据

Cove 规则书 `DD_EN_COVE_RULES` Note（与 Weald 同段）：

> There are some Areas with zero capacity. Heroes and Monsters can move through them, but they cannot end their turn there.

本项目不套 Weald 内部编号 W-03；Cove 拒绝文案引用「Cove 规则书 Note」。

## 挂钩

| 模块                                                      | 职责                                                                                        |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `packages/engine/src/cove/mechanics.ts`                   | `coveRoomTileBattleAreas`、`coveMechanicsActive`、`rejectIfCoveZeroCapacityEndTurn`         |
| `packages/engine/src/cove/battle/dungeon-battle-setup.ts` | `applyCoveBattleSetup` / `coveBattleCreationEnabled`（出征 region=cove 且板块已核实时启用） |
| `packages/engine/src/cove/rooms/room-tile-catalog.ts`     | 读取 `room_tile_geometry.json`；导出 `COVE_GEOMETRY_VERIFIED_TILES`                         |
| `packages/engine/src/shared/dungeon/encounter.ts`         | `finishTurn` 在 Weald 检查之后接 Cove                                                       |
| `packages/engine/src/shared/battle/battle.ts`             | `BattleSetup` / `BattleState` 增加 `coveMechanics`                                          |
| `packages/engine/src/weald/monsters/monster-summon.ts`    | 召唤落点：Cove 机制启用时同样禁止零容量区                                                   |

Weald 代码与行为未改（除共享「零容量区禁止召唤落点」多判 `coveMechanicsActive`）。

## 生产数据约束（未改 normalized）

- **tile 05**（Twin Idols）：目录已有 `zeroCapacityAreas: ["A","D"]`，但 `geometryVerified` 仍为 **false** → `coveRoomTileBattleAreas` 抛错，**不得**在生产出征路径启用。
- **tile 11**（Shambler's Room）：**唯一** `geometryVerified=true`；`zeroCapacityAreas=[]` → 投影无 `zeroCapacity` 标记（章鱼／珊布勒在 G 内，不单列零容量）。
- 未改任何板块的 `geometryVerified` / `usable` / `runtimeReady`；未发明新区块或邻接。

## 包隔离

- `coveMechanics` + `contentPacks` 含 `cove` 才拒绝零容量结束回合。
- 与 Weald `wealdMechanics` 独立；混搭时各看各旗标，互不污染。

## 测试

- `packages/engine/tests/cove/mechanics.test.ts`：夹具已核实板块（非生产 tile 05）、tile 11 无零容量、英雄穿行／结束回合、怪物 `finishMonsterTurn`、包隔离、tile 05 未核拒投影。
- 回归：`packages/engine/tests/weald/mechanics.test.ts`、`packages/engine/tests/cove/cove-i-embark-map.test.ts`。

## 待确认

- **tile 05 几何终核**：Kyries 对照 PDF 核准后，方可 `geometryVerified=true` 并进入出征战斗投影；本刀不代行。
- **Cove 普通房战斗全流程**：`dungeon-battle` 尚未接 Cove 房间牌选板；零容量 setup 函数已备，等房间接线刀调用。
