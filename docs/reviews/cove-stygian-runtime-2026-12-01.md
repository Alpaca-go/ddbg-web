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
| 08 Push | `resolveShuffle` Pull 朝 `coveHeroStartAreas`；满员截断（R-020/R-021）；等距邻接 tie-break **区域 id 升序**（**待确认**谁选落点） |
| 命令 | `command.ts` + `quest-save`：`coveStashSearch` / `coveUnearth` / `coveHideout` / `coveOldStorageSearch` / `coveBlessedIdol` |
| 测试 | `room-effects.test.ts`：各房普通 vs Stygian 行为差异 + Weald 回归夹具未改 |

## Q-186

简报已写入的 01–09 效果**已接线**；不再标「仍待核准」。下列为 UI/战役边缘，仍属待确认：

| 编号 | 内容 |
| ---- | ---- |
| 待确认 | Cove Stygian **正式出征**是否与 Weald 同路径开放（本刀不接村庄入口）。 |
| 待确认 | **08** 多条等距合法 Pull 路径时由谁选落点（R-020 仅写技能；实现暂用邻接 id 稳定排序，非已拍板）。 |

## 本刀故意未接

- Boss 10–12、普通房 `dungeon-battle` 全自动 Cove 板块、生产 `usable`/`geometryVerified` 翻转。
- 英雄/PvP/出征入口。

## 验证

```bash
pnpm typecheck
pnpm exec vitest run packages/engine/tests/cove/rooms/room-effects.test.ts packages/engine/tests/cove/rooms/stygian-room-effects.test.ts packages/engine/tests/weald/rooms/stygian-room-effects.test.ts
```