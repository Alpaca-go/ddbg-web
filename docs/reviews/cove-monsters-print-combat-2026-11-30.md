# Cove 普通怪物战斗数据印刷审阅（2026-11-30）

**分支**：`cursor/cove-monsters-ii-iii-f5cd`（基于 #835 头 `0ecb0ff…`，叠 #827）  
**印刷**：`MG_DD_05_EN_COVE` medium/large FRONT；对照 `print-notes-2026-11-30.md`  
**管线**：`attachVerifiedCoveMonster`（结构对齐 Weald `attachVerifiedWealdMonster`）

## 已录入（R-COVE-230 / R-COVE-232）

| Canonical ID               | 名称             |  级 | Speed | Life | 抗性 / 免疫（语义）         | 选招               |
| -------------------------- | ---------------- | --: | ----: | ---: | --------------------------- | ------------------ |
| `monster_medium:cove:p001` | Pelagic Shaman   |   I |     1 |    8 | bleed                       | 1–5/6–10（三技能） |
| `monster_medium:cove:p004` | Drowned Thrall   |   I |     0 |   10 | stun                        | 1–9/10             |
| `monster_medium:cove:p007` | Pelagic Grouper  |   I |     1 |    9 | bleed                       | 1–5/6–10           |
| `monster_medium:cove:p010` | Deep Stinger     |   I |     1 |    7 | stun + bleed                | 1–5/6–10           |
| `monster_medium:cove:p013` | Sea Maggot       |   I |     0 |    4 | stun                        | 仅技能 1           |
| `monster_medium:cove:p016` | Pelagic Guardian |   I |     0 |   16 | bleed + shuffle 抗          | 1–8/9–10           |
| `monster_medium:cove:p020` | Squiffy Ghast    | III |     4 |   33 | bleed 抗，stun 免           | 1–3/4–10           |
| `monster_large:cove:p001`  | Uca Major        |  II |     1 |   39 | stun + bleed 抗，shuffle 免 | 1–5/6–10           |
| `monster_large:cove:p002`  | Uca Major        |  II |     1 |   39 | 同 p001                     | 同 p001            |

`monster_medium:cove:p018` 保持 `large_monster_reference`，不写入战斗面。

技能主行均按 **Crit / critDamage / Acc / damage**（无独立 dodge，未编造）。位移类副效（Push/Pull）仅在卡面文本明确时写入 `coveAttack.shuffle`；状态类副效**未**写入 `monsterEffectPlan`（词典未确认）。

## 与 #860 父审核数字对齐说明

本 PR **未合入** Boss 栈；下列与 `print-notes-2026-11-30.md` / #860 已核对表一致（由 `coveAttack` 字段承载）：

- Pelagic Grouper、Sea Maggot、Drowned Thrall、Pelagic Guardian、Pelagic Shaman、Squiffy Ghast：与附件表各技能 Crit/Acc/距离行一致。
- Deep Stinger、Uca Major：按本次 PNG/PDF 复核（附件新对照）。
- Uca Major 第三枚防御栏图标在 extract 归入 `resistances_icons` 队列，语义按印刷记为 **shuffle 免疫**（`shuffleImmune: true`），与卡图 Immunities 栏一致。

## 仍待确认（效果图标）

| 实体             | 技能                           | 印刷副效（未写入语义 effects）                                      |
| ---------------- | ------------------------------ | ------------------------------------------------------------------- |
| Deep Stinger     | Shocker                        | 1t stun? + 1t debuff/blight? + 未命名图标                           |
| Deep Stinger     | Salty Gouge                    | 2×2t bleed? + 2t 副效 + 未命名图标                                  |
| Pelagic Shaman   | Stress Wave / Call of the Deep | +1 压力、治疗 9、2t 副效                                            |
| Pelagic Shaman   | 技能 3                         | 脚注角标「3」含义                                                   |
| Drowned Thrall   | 两技能                         | +1 压力；The Revenge 结算后 10♥                                     |
| Sea Maggot       | Brine                          | 2t 副效 + 未命名图标                                                |
| Pelagic Guardian | Octosestus / Barnacle Barrier  | 2t 副效、Self 增益行                                                |
| Squiffy Ghast    | 两技能                         | 2t 副效、红卡 `d47ccadef0`（仅出现在 lines_raw，未进 effect_lines） |
| Uca Major        | Arterial Pinch                 | 3×3t + 2t 副效图标语义                                              |

## 明确未做

出征 / 战役 / 当地牌堆、新词典 key、Boss 或召唤物改动、Playwright 变更。

## 验证

- `pnpm typecheck`、`pnpm lint`
- `packages/data/tests/cove/monsters/monsters.build.test.ts`
- `packages/engine/tests/shared/core/content-packs.test.ts`
