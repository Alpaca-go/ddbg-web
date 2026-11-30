# Cove Siren I–III 战斗管线审阅（2026-11-30）

## 范围

- `boss_ability:cove:p007`–`p012`（含描述 I–III 与战斗 I–III）
- `monster_large:cove:p006`–`p008`；召唤物见下表
- `boss:cove:siren:1`–`3`；`room:cove:10`
- Stygian +1 Crit：仅 `monster_large:cove:p006`–`p008`

## t70u 印刷回改（2026-11-30）

- 技能行 **Crit / critDamage / Acc / damage**；Pressure Crash 距离 **2**。
- Siren Speed **1 / 2 / 3**；抗性 **bleed**；免疫仅 **stun**。
- 召唤全技能按印刷录入；目录 **level** 为印本等级（Squiffy **III**，其余多为 **I**）。
- 无独立 dodge 印刷则不填 dodge。

## 召唤物 ID（遭遇对照）

| 遭遇 | Devour（slot 2）           | Pressure Crash（slot 1）   |
| ---- | -------------------------- | -------------------------- |
| I    | `monster_medium:cove:p007` | `monster_medium:cove:p013` |
| II   | `monster_medium:cove:p004` | `monster_medium:cove:p016` |
| III  | `monster_medium:cove:p001` | `monster_medium:cove:p020` |

## 已落地

- 数据：`siren_i.json` / `siren_higher.json`（t70u 重建）；目录 `boss_abilities` / `boss_combat_cards` 标记 Siren 栈 `combatReady`
- 脚本：`boss:cove:siren:1`–`3`；先攻 2、每回合 2 行动
- 战斗：Devour / Pressure Crash 技能结算后 `targetArea` 召唤（`playMonsterSkill` 与 **Crowded 多目标** `playMonsterSkillTargets` 均已挂链）
- 威胁背面：按印刷原文登记 **Songs in the Dark** / **Luring Tunes**（`stub`，见待确认）
- `COVE_BOSS_DESCRIPTION_CARD_ID`：Siren II/III 描述卡 `p008`/`p009`
- R-036：Stygian +1 Crit 写入 Siren 大型卡

## 待确认 / hold

- Brine 2t 图标、The Revenge「10」、Barnacle Barrier、Call of the Deep、Shaman 技能 3 选招、Ghast 2t/红卡效果
- **Song of Desire** / **Luring Tunes** / **Songs in the Dark** 完整运行时
- 召唤姿态 `support`；#845 几何

## 验证

`pnpm typecheck` · `pnpm lint` · `cove-boss-catalog.build.test.ts` · `siren-*.test.ts` · `stygian-boss-crit.test.ts`
