# Cove Shambler I–III 战斗管线审阅（2026-11-30）

## 范围

- `boss_ability:cove:p001`–`p006`：`combatReady` + `textOnly:false`
- `monster_large:cove:p003`–`p005`、`monster_medium:cove:p023`/`p025`/`p027`
- `room:cove:11` 引用（几何仍 hold）
- 引擎：`boss:cove:shambler:1`–`3`；开战 Torch=0、至多 2 触手、`battleStartTentacle`
- Stygian +1 Crit：仅三张大号 Shambler 卡

## 已接

- 数据：`shambler_i.json` / `shambler_higher.json` + 目录 `boss_*` 的 Shambler 行
- 威胁：Thick Darkness（进地牢 Torch −1/−2/−3）、I 级 Unfortunate Events 钩子；II/III 村庄 Dreamlight / Dark Sun 声明
- 开战链：`applyShamblerBattleStart` 挂在 `startBattle`（cauldron 之后）

## Q-186（pendingReview）

- Stentorious Lament 的 `buff −1` 语义
- Clapperclaw 自身 `debuff 2t` 作用域
- Shambler 选招 AI / 技能完整运行时
- Dreamlight / Dark Sun / Unfortunate Events 村庄周逻辑执行
- `room:cove:11` 几何与 Altar 行动

## 验证

- `pnpm typecheck`
- `pnpm lint`
- Vitest：`cove-boss-catalog.build.test.ts`、`shambler-i*.test.ts`、`stygian-boss-crit.test.ts`
