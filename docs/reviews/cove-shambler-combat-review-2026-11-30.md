# Cove Shambler I–III 战斗管线审阅（2026-11-30）

## 范围

- `boss_ability:cove:p001`–`p006`：`combatReady` + `textOnly:false`（仅 Shambler）
- `monster_large:cove:p003`–`p005`、`monster_medium:cove:p023`/`p025`/`p027`
- `room:cove:11` 引用（几何仍 hold）
- 引擎：`boss:cove:shambler:1`–`3`；开战 Torch=0、至多 2 触手、`battleStartTentacle`（无 fixedStance）
- Stygian +1 Crit：仅 `monster_large:cove:p003`–`p005`

## 父审核已落实（t64u）

| 项                     | 修正                                                                                                               |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------ |
| dodge / speed          | `1f5d70530d` 旁数字写入 **dodge**（Shambler 0/1/2，Tentacle 2/3/4）；**speed 不录入**（`1b78baf593` 行无印刷数字） |
| Shambler II critDamage | 技能 1/2：`critDamage` 2→**3**（与印刷 Crit 0 … **3** Acc 10 … 2 一致）；技能 3 仍为 5/10/3                        |
| summon                 | 技能 1/2 末效 `1cc634726b` → **`kind: summon`**（非 disease）                                                      |
| Clapperclaw            | 自身 `a7a0b9209f` → **`buff` 2t**（非 debuff）                                                                     |
| 抗性 / 免疫            | 仅保留已核准 **blight + bleed**（印刷顺序）；删除无依据 stun/shuffle/免疫 debuff                                   |
| Stentorious Lament     | 首效 **`life` 1t**（F7，非 debuff）；**stress +1** 保留；**buff −1** 未收录，仅 `pendingRuleDetails`               |
| 开战站位               | 移除 `setup.shamblerStance` / `tentacleStance` 与 summon `fixedStance`                                             |

## Q-186 仍 hold

- speed（F11 无数字）
- 抗性行 `730a1c073a`、`11005c7ecb`（F7 life）、免疫 `ec94a38a82`；触手抗性行 F7 语义
- summon 目标 / 数量 / 时机（非能力卡开战触手）
- Stentorious **life 1t** 运行时语义；**buff −1**（`48dba55bf2`）
- 开战触手 **站位**（无核准图标；按空位顺序写入）
- 选招 AI、村庄 Dreamlight / Dark Sun / Unfortunate Events **周执行**、`room:cove:11` 几何

## 验证

- `pnpm typecheck`
- `pnpm lint`
- Vitest：`cove-boss-catalog.build.test.ts`、`shambler-i*.test.ts`、`stygian-boss-crit.test.ts`
