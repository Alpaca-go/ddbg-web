# Cove Stygian 房间运行时接线（2026-12-01）

状态：**九张普通房 01–09 基线 + Stygian 替换效果**已接入数据与战斗运行时；**未**开放 Cove Stygian 正式战役出征入口。

## 本刀已接

| 项目 | 说明 |
| ---- | ---- |
| 数据 | `room-effect-catalog.ts` / `stygian_rooms.json`：01–09 `runtimeReady: true` |
| 区域 | `applyCoveRoomEffectToAreas` + `applyCoveBattleSetup`（`coveMechanics` overlay） |
| 01 | Circle of Protection：Protection 同步、星区怪物不能离开 |
| 02 | Deep Pool：`completeTurnStart` 跳过首行动；Stygian +1 压力 |
| 03 | Stash：`coveStashSearch`（2 行动、无怪、+10 金/场一次）；Stygian `2×DL` 伤口 |
| 04 | Unearth：`coveUnearth`（1 行动 + tool 补给 + 抽饰品）；Stygian +1 压力 |
| 05 | Twin Idols：`cove-speed` SPD；回合结束 Cursed/Blessed 怪癖；Stygian `coveBlessedIdol` |
| 06 | Sharp Stones：shuffle 进区 + 回合结束；Hideout `coveHideout` |
| 07 | Old Storage：`coveOldStorageSearch`（d10 表）；Stygian 搜索前 +1 压力 |
| 08 | Sea Rites：开局 `coveHeroStartAreas`；Sea Waters SPD/Acc；轮末 Rite push/治疗 |
| 09 | Echo：**任意来源**治疗/增益（技能、`useProvision`、回合结束治疗等）均 `withCoveEchoAfterBattleUpdate`；Stygian +1 压力 |
| 08 Push | `resolveShuffle` Pull 朝 `coveHeroStartAreas`；满员截断（R-020/R-021）；等距合法邻接 **随机落点**（Kyries 2026-12-01 拍板，消费 `state.seed` + `battle.rngCursor`） |
| 命令 | `command.ts` + `quest-save`：`coveStashSearch` / `coveUnearth` / `coveHideout` / `coveOldStorageSearch` / `coveBlessedIdol` |
| dungeon-battle | `selectCoveRoomTile` + `readExpeditionRoomTile` + `startDungeonBattle` → `applyCoveBattleSetup`（同 Weald 模式）；`coveMechanics` 仍靠 `coveBattleCreationEnabled`（含 `geometryVerified`） |
| 测试 | `room-effects.test.ts` + `cove/battle/dungeon-battle-setup.test.ts`；Weald 回归未改 |

## Q-186

简报已写入的 01–09 效果**已接线**；不再标「仍待核准」。下列为 UI/战役边缘，仍属待确认：

| 编号 | 内容 |
| ---- | ---- |
| 待确认 | Cove Stygian **正式出征**是否与 Weald 同路径开放（本刀不接村庄入口）。 |

## 本刀故意未接

- Boss 10–12、生产 `usable`/`geometryVerified`/`runtimeReady` 翻转（普通房 01–09 几何核实前 **不能** 开 `coveMechanics`）。
- 村庄正式 Stygian / Cove 出征入口（R-274）。
- 英雄/PvP。

## 验证

```bash
pnpm typecheck
pnpm exec vitest run packages/engine/tests/cove/ packages/engine/tests/weald/rooms/stygian-room-effects.test.ts
```