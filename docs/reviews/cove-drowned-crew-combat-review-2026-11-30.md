# Cove Drowned Crew I–III 战斗管线审阅（2026-11-30）

## 范围

- `boss_ability:cove:p013`–`p018`（描述 I–III + 战斗 I–III）
- `monster_large:cove:p009`–`p011`；召唤物 `monster_medium:cove:p029`–`p031`
- `boss:cove:drowned-crew:1`–`3`；`room:cove:12`
- Stygian +1 Crit：仅 `monster_large:cove:p009`–`p011`

## 印刷核对（2026-11-30）

- 技能行 **Crit / critDamage / Acc / damage**。
- 2026-12-04 复核大型 FRONT p9–11 和中型 FRONT p29–31。Drowned Crew 和 Anchorman 的黄色 Dodge 栏均为 **0 / 1 / 2**，各面一枚蓝色 Speed 图标，速度均为 **1**。Drowned Crew Life **66 / 100 / 139**，抗性 stun + bleed，免疫 shuffle。
- 选招 **1 = 1–2，2 = 3–4，3 = 5–10**。
- Mutiny 4t 按 **debuff** 录入；Boarding Clutch 出血按 bleed 录入。
- Anchorman Heave To!：III damage **7**（PNG 核对）；Self +Life 按 **heal** 录入；1t stun、2t debuff、Pull 3。

## 已落地

- 数据：`drowned_crew_i.json` / `drowned_crew_higher.json`；目录 `boss_abilities` / `boss_combat_cards` 标记 Drowned Crew 栈 `combatReady`
- 脚本：`boss:cove:drowned-crew:1`–`3`；先攻 2、每回合 2 行动
- 战斗：All Hands On Deck —— `prepareMonsterAction` 无 Anchorman 时召唤同级 Anchorman（`stanceArea`），代替本回合 Skill
- 威胁背面：Merry/Haunted/Eldritch Shanties 与 Repay/Repay More/Repay All 按印刷 **stub**
- `COVE_BOSS_DESCRIPTION_CARD_ID`：Drowned Crew `p013`–`p015`
- R-036：Stygian +1 Crit 写入 Drowned Crew 大型卡（不含 Anchorman）

## 2026-12-04 正式部署

- 12 号已签板块用于 Face the Threat。按核心规则书第 31 页，All Hands On Deck 取首个空姿态位，根据板块映射摆放锚工并将先攻洗入本轮。
- 房间卡 FRONT p12 的 Drowning Waters 作用于 G／H／J。怪物攻击这些区域内的英雄时 Acc +1。
- 复核 Mutiny 的 Debuff 4t 和 Heave To! 的自疗图标。Shanties 效果及 Repay 见 [12-02 审阅](./cove-boss-ability-runtime-2026-12-02.md)。Haunted Shanties 的最高 Life 并列按 Q-196 选姿态轨最靠前的单位。

## 验证

`pnpm typecheck` · `pnpm lint` · `cove-boss-catalog.build.test.ts` · `drowned-crew-*.test.ts` · `stygian-boss-crit.test.ts`
