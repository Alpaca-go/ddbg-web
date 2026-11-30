# Cove Siren I–III 战斗管线审阅（2026-11-30）

## 范围

- `boss_ability:cove:p007`–`p012`（含描述 I–III 与战斗 I–III）
- `monster_large:cove:p006`–`p008`；召唤物见下表
- `boss:cove:siren:1`–`3`；`room:cove:10`
- Stygian +1 Crit：仅 `monster_large:cove:p006`–`p008`

## 召唤物 ID（对照 Boss Abilities FRONT p10–p12）

| 等级 | Devour（slot 2）                           | Pressure Crash（slot 1）                    |
| ---- | ------------------------------------------ | ------------------------------------------- |
| I    | `monster_medium:cove:p007` Pelagic Grouper | `monster_medium:cove:p013` Sea Maggot       |
| II   | `monster_medium:cove:p004` Drowned Thrall  | `monster_medium:cove:p016` Pelagic Guardian |
| III  | `monster_medium:cove:p001` Pelagic Shaman  | `monster_medium:cove:p020` Squiffy Ghast    |

## 已落地

- 数据：`siren_i.json` / `siren_higher.json`；目录 `boss_abilities` / `boss_combat_cards` 标记 Siren 栈 `combatReady`
- 脚本：`boss:cove:siren:1`–`3`；先攻 2、每回合 2 行动
- 战斗：Devour / Pressure Crash 技能结算后 `targetArea` 召唤（`playMonsterSkill` 与 **Crowded 多目标** `playMonsterSkillTargets` 均已挂链）
- 威胁背面：按印刷原文登记 **Songs in the Dark** / **Luring Tunes**（`stub`，见待确认）
- `COVE_BOSS_DESCRIPTION_CARD_ID`：Siren II/III 描述卡 `p008`/`p009`
- R-036：Stygian +1 Crit 写入 Siren 大型卡

## 待确认 / hold

- **Song of Desire**：回合首动强制英雄位移 + 魅惑（R38–R39）未接
- **Luring Tunes**：村庄准备日建筑抽签运行时未接（`stub`）
- **Songs in the Dark**：scout 火把 −1 / −2、探索空白重掷（`stub`）
- 召唤姿态固定 `support`；与 #845 几何 / summon 图标语义未终审
- 多 copy 中型卡（如 `p007` 三印 I–III）在目录中按等级登记；战斗写入使用构建源单卡 life（同级脚本指同一 canonical id）
- 旧草案 `Distressing Times` / `Captivating Call` / `High Tide` 命名已废弃，对齐印刷 **Devour** / 能力卡背面

## 验证

`pnpm typecheck` · `pnpm lint` · `cove-boss-catalog.build.test.ts` · `siren-*.test.ts` · `stygian-boss-crit.test.ts`
