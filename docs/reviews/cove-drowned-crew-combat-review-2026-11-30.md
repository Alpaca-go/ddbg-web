# Cove Drowned Crew I–III 战斗管线审阅（2026-11-30）

## 范围

- `boss_ability:cove:p013`–`p018`（描述 I–III + 战斗 I–III）
- `monster_large:cove:p009`–`p011`；召唤物 `monster_medium:cove:p029`–`p031`
- `boss:cove:drowned-crew:1`–`3`；`room:cove:12`
- Stygian +1 Crit：仅 `monster_large:cove:p009`–`p011`

## 印刷核对（2026-11-30）

- 技能行 **Crit / critDamage / Acc / damage**；大型卡无独立 dodge，未录入 dodge。
- Drowned Crew Speed **0 / 1 / 2**；Life **66 / 100 / 139**；抗性 stun + bleed；免疫 shuffle。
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

## 待确认 / hold

- All Hands On Deck 召唤落点 / 姿态（当前优先 ranged→support 占位；#845 几何）
- Shanties buff 图标语义、Repay 金币 key、完整威胁被动运行时
- Mutiny 4t / Anchorman Self 治疗图标与引擎语义最终对齐

## 验证

`pnpm typecheck` · `pnpm lint` · `cove-boss-catalog.build.test.ts` · `drowned-crew-*.test.ts` · `stygian-boss-crit.test.ts`
