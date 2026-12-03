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

## 2026-12-03 普通出征接线

Pelagic Grouper（medium FRONT p7–9）的 Seaward Slash 与 Spearfishing 均无附加效果行。正式 I 级地点牌堆的三张副本已接入战斗，使用本稿核对的攻击、抗性与选招记录。旧存档可从可信回放恢复原占位目录，继续严格校验牌序、游标和玩家状态。

| 怪物                       | 接线进度与剩余复核                                                                                                                        |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Deep Stinger（p10–12）     | 三张副本已接正式战斗。Shocker 结算 Stun 1t、Debuff 1t、Disease。Salty Gouge 结算 Bleed 2×2t、Debuff 2t、Disease。                         |
| Sea Maggot（p13–15）       | 三张副本已接正式战斗。Brine 结算 Debuff 2t、Disease。Siren 召唤物同一处修正在独立 Boss PR。                                               |
| Pelagic Guardian（p16–17） | 两张副本已接正式战斗。Octosestus 施加 Bleed 2×2t，Barnacle Barrier 无需攻骰，施加自身 Guard 1t、Buff 2t。Siren 的 II 级召唤版本仍待比对。 |
| Drowned Thrall（p4–6）     | The Revenge 的 10 点伤口已有 12 月 3 日核准记录。需落实攻击结算后的受伤主体、时序及死亡交接。                                             |
| Pelagic Shaman（p1–3）     | 需核 Call of the Deep 的治疗和 Buff 目标，以及技能 3 的选招条件。                                                                         |

图标依据见 [12 月 3 日 13 枚词典记录](./cove-kyries-2026-12-03-13-icons-dictionary.md) 与 [10 点伤口核准](./cove-t62u-merged-into-2026-12-03.md)。

II 级 Uca Major 的 Arterial Pinch 现有提取为 Bleed 3×3t、Debuff 2t，Tidal Slam 为 Stun 1t、Push 3。两张大型卡的色标与中型参考卡配对仍待核图。III 级 Squiffy Ghast 的 Offkilter Jig 红卡已核准为负面怪癖图标，仍需确认真实卡面位置、触发时机和是否实际抽牌，当前效果行漏录该图标。

## 普通 I 级战斗面复核

对照中型怪物 FRONT p7、p10、p13、p16 与核心规则书 R24。Pelagic Grouper 和 Deep Stinger 都是 Dodge 1、Speed 2。Pelagic Grouper 在进攻／防御固定用技能 1，远程／辅助固定用技能 2。Sea Maggot 和 Pelagic Guardian 都是 Dodge 0、Speed 1，胸甲标记为常驻 Protection。Guardian 左栏还印有位移抗性。以上复核只涉及普通出征目录，Boss 召唤面另行对齐。
