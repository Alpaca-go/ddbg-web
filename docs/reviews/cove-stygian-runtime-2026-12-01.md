# Cove Stygian 房间运行时接线（2026-12-01）

状态：**目录级替换挂钩已接**（`readActiveCoveStygianRoom` / `readActiveStygianRoom` 回退）；**未**写入房间战斗效果、未开放 Cove Stygian 正式战役入口。

## 本刀已接

| 项目 | 说明 |
| ---- | ---- |
| 引擎 | `packages/engine/src/cove/rooms/stygian-room-effects.ts`：`mode === "stygian"` 且 `stygianRoomRules === "full"` 且内容包含 `cove` 时，对 `room:cove:01`–`09` 活动房返回 `stygian_rooms.json` 中对应卡 |
| 统一入口 | `readActiveStygianRoom` 在核心 / Weald 未命中后回退 `readActiveCoveStygianRoom` |
| UI | `RoomCardFace` 增加 Cove Stygian 印刷正面缓存路径（`stygian_room:cove:NN`）；Weald 同时支持 canonical `stygian_room:weald:NN` |
| 测试 | `packages/engine/tests/cove/rooms/stygian-room-effects.test.ts`：包隔离、模式 / 规则闸门、牌堆不含 Stygian 实体、Weald 不串包 |

依据：核心规则书 p.36 Stygian 替换程序（由核心 / Weald 已落代码类推）；Cove 印刷组件表「9 Stygian Room Cards」；数据审阅 [cove-stygian-rooms-review-2026-11-28.md](./cove-stygian-rooms-review-2026-11-28.md)。

## 本刀故意未接

- `reviewedEffect`、房间战斗区域覆盖、结束回合钩子（全部 **Q-186** 停点）。
- Cove 地点 Stygian 村庄正式出征、Boss +1 Crit 生产路径声明。
- 普通房 `dungeon-battle` 选板、零容量 / 几何 `geometryVerified`、lair / overlap hash。
- 英雄、PvP、Boss 战斗运行时。

## 待确认

| 编号 | 内容 |
| ---- | ---- |
| Q-186 | 九张 Cove Stygian 效果与图标语义须 Kyries 逐卡核准后方能写入 `reviewedEffect` 与战斗模块。 |
| 待确认 | Cove Stygian 出征是否与 Weald 同路径开放（`stygianRoomRules: "full"` + 村庄入口）；本刀仅数据 / 替换查询，不声明战役已开放。 |

## 附带修复

- `packages/engine/tests/cove/mechanics.test.ts`：去掉 `coveMechanics: undefined` 强转（TypeScript 6 下 typecheck 失败），与同文件「关 cove 旗标」写法一致。

## 验证

- `pnpm typecheck`
- `pnpm exec vitest run packages/engine/tests/cove/rooms/stygian-room-effects.test.ts packages/engine/tests/weald/rooms/stygian-room-effects.test.ts`