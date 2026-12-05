# Cove 普通怪物战斗数据印刷审阅（2026-11-30）

**分支**：`cursor/cove-monsters-ii-iii-f5cd`（基于 #835 头 `0ecb0ff…`，叠 #827）  
**印刷**：`MG_DD_05_EN_COVE` medium/large FRONT；对照 `print-notes-2026-11-30.md`  
**管线**：`attachVerifiedCoveMonster`（结构对齐 Weald `attachVerifiedWealdMonster`）

## 已录入（R-COVE-230 / R-COVE-232）

| Canonical ID               | 名称             |  级 | Speed | Life | 抗性 / 免疫（语义）         | 选招                                    |
| -------------------------- | ---------------- | --: | ----: | ---: | --------------------------- | --------------------------------------- |
| `monster_medium:cove:p001` | Pelagic Shaman   |   I |     3 |    8 | bleed                       | 进攻固定 3，其余 1–5/6–10               |
| `monster_medium:cove:p004` | Drowned Thrall   |   I |     1 |   10 | stun                        | 1–9/10                                  |
| `monster_medium:cove:p007` | Pelagic Grouper  |   I |     1 |    9 | bleed                       | 1–5/6–10                                |
| `monster_medium:cove:p010` | Deep Stinger     |   I |     1 |    7 | stun + bleed                | 1–5/6–10                                |
| `monster_medium:cove:p013` | Sea Maggot       |   I |     0 |    4 | stun                        | 仅技能 1                                |
| `monster_medium:cove:p016` | Pelagic Guardian |   I |     0 |   16 | bleed + shuffle 抗          | 1–8/9–10                                |
| `monster_medium:cove:p020` | Squiffy Ghast    | III |     3 |   33 | bleed 抗，stun 免           | 进攻／防御 1–3 / 4–10，远程／辅助固定 1 |
| `monster_large:cove:p001`  | Uca Major        |  II |     1 |   39 | stun + bleed 抗，shuffle 免 | 1–5/6–10                                |
| `monster_large:cove:p002`  | Uca Major        |  II |     1 |   39 | 同 p001                     | 同 p001                                 |

`monster_medium:cove:p018` 保持 `large_monster_reference`，不写入战斗面。

技能主行均按 **Crit / critDamage / Acc / damage**（无独立 dodge，未编造）。位移类副效（Push/Pull）仅在卡面文本明确时写入 `coveAttack.shuffle`；状态类副效**未**写入 `monsterEffectPlan`（词典未确认）。

## 与 #860 父审核数字对齐说明

本 PR **未合入** Boss 栈；下列与 `print-notes-2026-11-30.md` / #860 已核对表一致（由 `coveAttack` 字段承载）：

- Pelagic Grouper、Sea Maggot、Drowned Thrall、Pelagic Guardian、Pelagic Shaman、Squiffy Ghast：与附件表各技能 Crit/Acc/距离行一致。
- Deep Stinger、Uca Major：按本次 PNG/PDF 复核（附件新对照）。
- Uca Major 第三枚防御栏图标在 extract 归入 `resistances_icons` 队列，语义按印刷记为 **shuffle 免疫**（`shuffleImmune: true`），与卡图 Immunities 栏一致。

## 仍待确认（效果图标）

| 实体             | 技能                          | 印刷副效（未写入语义 effects）            |
| ---------------- | ----------------------------- | ----------------------------------------- |
| Deep Stinger     | Shocker                       | 1t stun? + 1t debuff/blight? + 未命名图标 |
| Deep Stinger     | Salty Gouge                   | 2×2t bleed? + 2t 副效 + 未命名图标        |
| Sea Maggot       | Brine                         | 2t 副效 + 未命名图标                      |
| Pelagic Guardian | Octosestus / Barnacle Barrier | 2t 副效、Self 增益行                      |
| Uca Major        | Arterial Pinch                | 3×3t + 2t 副效图标语义                    |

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
| Drowned Thrall（p4–6）     | 三张副本已接正式战斗，2026-12-04 核对见下。                                                                                               |
| Pelagic Shaman（p1–3）     | 三张副本已接正式战斗，2026-12-04 核对见下。                                                                                               |

图标依据见 [12 月 3 日 13 枚词典记录](./cove-kyries-2026-12-03-13-icons-dictionary.md) 与 [10 点伤口核准](./cove-t62u-merged-into-2026-12-03.md)。

II 级 Uca Major 的 Arterial Pinch 现有提取为 Bleed 3×3t、Debuff 2t，Tidal Slam 为 Stun 1t、Push 3。两张大型卡的色标与中型参考卡配对仍待核图。III 级 Squiffy Ghast 的 Offkilter Jig 红卡已核准为负面怪癖图标，具体结算与准入见下方 Q-193。

## 普通 I 级战斗面复核

对照中型怪物 FRONT p7、p10、p13、p16 与核心规则书 R24。Pelagic Grouper 和 Deep Stinger 都是 Dodge 1、Speed 2。Pelagic Grouper 在进攻／防御固定用技能 1，远程／辅助固定用技能 2。Sea Maggot 和 Pelagic Guardian 都是 Dodge 0、Speed 1，胸甲标记为常驻 Protection。Guardian 左栏还印有位移抗性。以上复核只涉及普通出征目录，Boss 召唤面另行对齐。

## 2026-12-04 Pelagic Shaman

逐页核对 Cove 中型怪物 FRONT p1–3，并按核心规则书 p19–20、p24（规格书 §6.5、§6.10）解释属性栏、效果作用域和姿态组。I 级后排三张副本使用 Life 8、Dodge 1、Speed 3、流血抗性。进攻固定使用技能 3，防御、远程和辅助共用 d10 表，1–5 使用技能 1，6–10 使用技能 2。

- Stress Wave 精确射程 2，以英雄最多的区域为目标，最多选两名英雄。自身 Push 1，命中目标压力 +1。
- Call of the Deep 精确射程 1，选择伤口最多的友方怪物，平手按姿态。该目标治疗 9 并获得 Buff 2t，结算不掷攻击骰。
- Ceremonial Cut 精确射程 0，选择最近英雄。Crit 1/伤害 6，Acc 7/伤害 3。

普通出征场景覆盖牌堆部署、开战校验、无攻击骰的治疗和增益、进攻姿态固定选招，以及仅 Shaman 为占位的旧档严格回放。Siren III 的单独召唤目录与 Boss 出征另行接线。重新生成 Cove 怪物目录时同步带入基线已经登记的印刷图标语义。

## 2026-12-04 Drowned Thrall

逐页核对 Cove 中型怪物 FRONT p4–6。I 级前排三张副本使用 Life 10、Dodge 0、Speed 1 和眩晕抗性。四种姿态共用 d10 表。1–9 使用 Gargling Grab，10 使用 The Revenge。

- Gargling Grab 精确射程 0，选择最近的一名英雄。命中目标压力 +1。
- The Revenge 精确射程 1，以英雄最多的区域为目标，最多四名英雄共用一次攻骰。自身先 Pull 1，命中目标压力 +1。整次攻击结算完毕后，自身只承受一次 10 点伤口，按核心规则书 p24–25 处理阵亡、补位与胜负。10 点伤口采用 [12 月 3 日 F56 核准](./cove-t62u-merged-into-2026-12-03.md)。

17 张 I 级当地实体的参战断言和旧占位存档已验证。The Revenge 的测试使用正常选招和位移续接命令，覆盖四目标共享攻骰、一次性自身伤口、阵亡补位和最后一只怪物阵亡时判胜。III 级 Squiffy Ghast 的后续复核见下方。

## 2026-12-04 Squiffy Ghast

逐页核对 Cove 中型怪物 FRONT p20–22。III 级后排三张副本使用 Life 33、Dodge 4、Speed 3、流血抗性和眩晕免疫。进攻／防御共用选招表，d10 1–3 使用技能 1，4–10 使用技能 2。远程／辅助固定使用技能 1。卡面栏位和姿态组按核心规则书 p24 解释。

- Maddening Shanty 精确射程 2，选择最远的一名英雄。自身 Pull 2，命中目标 Debuff 2t、压力 +2。
- Offkilter Jig 精确射程 2，以英雄最多的区域为目标，最多四名英雄。自身 Push 2，目标效果行依次印有压力 +1 和红色负面怪癖牌。按原页补齐提取中的红卡位置及原行核对，已核实的目标上限和效果写入规则数据。

[Q-193 已确认](../rulings.md#q-193)。Offkilter Jig 按姿态顺序处理每名命中并存活的英雄，先结算压力 +1，存活者再抽一张负面怪癖。第四怪癖沿用核心规则书 p26，需替换时从下一名目标续接。三张副本已接 III 级普通遭遇，旧档占位目录走严格回放兼容。最终集中核验覆盖姿态、四目标、压力致死时跳过抽牌、第四怪癖选择与旧档。
