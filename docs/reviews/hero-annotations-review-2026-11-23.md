# 18 名英雄注解复核汇总（2026-11-23）

由 2026-11-23 同批次 10 份逐英雄注解核对记录归并而成。

---

<!-- 来源：docs/reviews/four-core-2026-11-23.md -->

## 四核心技能复核（Crusader / Hellion / Highwayman / Vestal）— 2026-11-23

范围：`hero_skill:core:h01/h02/h04/h05`，共 84 张（4 英雄 × 7 技能 × I–III）。
证据来源：

- [docs/phases/phase2/phase2-four-core-skills-2026-10-11.md](../phases/phase2/phase2-four-core-skills-2026-10-11.md)：
  84 页逐页对照页面图像，核对卡名、等级、姿态、射程、目标数、Acc/Crit、伤害/治疗与左右效果框；
- `packages/engine/tests/shared/core/four-core-skills.test.ts`：对全部 84 张使用真实 `applyCommand`、
  真实英雄属性与 Bone Soldier 卡，覆盖最大目标数、未消费效果框、共用命中骰、
  无 Acc 不耗骰、不可变输入、同种子回放；
- 条件伤害、状态、Wound、Bleed 的逐卡读数见该文档「接线重点」。

### 重点机制

| 机制                        | 数据/引擎处理                                                                                     |
| --------------------------- | ------------------------------------------------------------------------------------------------- |
| Zealous Accusation（R-062） | 红裂口按 damage；Crit 0/9、Acc 9/5、9/11、12/7 与页核对                                           |
| 条件伤害 5 族 15 张         | Smite / Holy Lance / Mace Bash / Hand of Light 对 Unholy +1/+2/+3；Pistol Shot 对 Marked +2/+3/+4 |
| Bleed 三族                  | If It Bleeds 2×2t/3×3t/4×3t；Bleed Out 3×2t/3×3t/4×3t；Open Vein 2×2t/2×3t/3×3t                   |
| Bleed Out 自身 Wound        | 3/4/5，由 `hero-skill.ts` 的 `readSelfWound` 文本解析；落空仍结算、防护不减、多目标只结算一次     |
| Adrenaline Rush II/III      | 重排左右框；自身 + 1/2 名友方移除 Bleed/Blight + Buff 2t，无 Acc                                  |
| Inspiring Cry II/III        | 自身 Heal 1 / Stress −1 只结算一次；目标效果按 support 注解逐目标                                 |
| Point Blank Shot            | 自身与目标 Push 1，文本解析                                                                       |
| Bulwark of Faith            | 自身 Protection + Mark + Light                                                                    |

### 结论

84 张全部 `confirmed`。这批的证据强度高于本次其余批次：有逐页核对记录 +
真实命令测试，且测试覆盖了 84 张而不是抽样。

### 注意

- 本批没有新增数据改动。
- `four-core-skills.test.ts` 使用 Bone Soldier 作为靶子；它验证的是「效果被消费、命令可回放」，
  不等于逐条数值与规则书再对照一遍——后者以 phase2 文档的页面核对为准。

---

<!-- 来源：docs/reviews/bounty-hunter-arbalest-2026-11-23.md -->

## Bounty Hunter / Arbalest 技能复核 — 2026-11-23

范围：Bounty Hunter（h03，p043–p063）、Arbalest（h08，p148–p168），各 21 张。

### Bounty Hunter

依据：`docs/phases/phase4/phase4-collect-bounty-2026-10-16.md`、`bounty-status-skills.test.ts`、R-141。

| 技能                 | 数据                                                                          |
| -------------------- | ----------------------------------------------------------------------------- |
| Collect Bounty I–III | 条件伤害 +1/+2 vs Humans、+2/+3 vs Marked；p044 Acc `1O` 已按 R-141 修正为 10 |
| Mark for Death I–III | 目标 Mark 3t + Debuff 2/2/3t；自身 Buff 2/3/3t；射程 0–2                      |
| Come Hither I–III    | 目标 Mark 2/2/3t + Pull 2；射程 2                                             |
| Uppercut I–III       | 目标 Stun 1t + Push 2                                                         |
| Flashbang I–III      | 目标 Stun 1t；Push/Pull 1/2/3 自选                                            |
| Finish Him I–III     | 条件伤害 +2/+3/+4 vs Stunned；射程 0–1                                        |
| Caltrops I–III       | 目标 Bleed 2/3/3 + Debuff 1/2/3t；射程 2                                      |

21/21 confirmed。

### Arbalest

依据：`docs/phases/phase4/phase4-core-trio-skills-2026-10-24.md`（I 级）、core-higher 注解（II/III）、
`core-trio-skills.test.ts`、`core-higher-skills.test.ts`。

| 技能                      | 数据                                            |
| ------------------------- | ----------------------------------------------- |
| Sniper Shot I–III         | 条件伤害 +3/+5/+9 vs Marked；射程 2             |
| Suppressive Fire I–III    | 目标 Debuff 1/2/3t；两目标；射程 1–2            |
| Sniper's Mark I–III       | 目标 Mark 2/3/4t                                |
| Bola I–III                | 自身 Push 1/2/2 + 目标 Push 2；两目标           |
| Blindfire I–III           | 自身 Push 1/2/2；射程 0–2                       |
| Battlefield Bandage I–III | 自身 Buff 2t；目标治疗 6/4、8/5、10/7           |
| Rallying Flare I–III      | 清除自身/友方 Stun+Mark；目标 Monster Debuff 2t |

21/21 confirmed。Arbalest 通过后，Musketeer 可按 Q-185 同步（parity 测试已存在）。

### 注意

- 两批均无数据改动。
- Bounty Hunter 的 Push/Pull 与 Ignores 走文本解析；Arbalest 的 Push 同样。

---

<!-- 来源：docs/reviews/core-remaining-2026-11-23.md -->

## 剩余核心英雄技能复核（Jester / Plague Doctor / Grave Robber / Occultist / Abomination）— 2026-11-23

范围：h06、h07、h09、h10、h11，共 105 张（5 英雄 × 21，含 Abomination 3 张双面变身卡）。

### 证据来源

| 英雄          | 依据                                                                                                                                                      |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Jester        | `docs/phases/phase4/phase4-core-trio-skills-2026-10-24.md`（I 级）+ core-higher 注解（II/III）+ `core-trio-skills.test.ts` / `core-higher-skills.test.ts` |
| Plague Doctor | `docs/phase4-plague-*` 记录 + `plague-dot/-multi/-support` 测试 + core-higher                                                                             |
| Grave Robber  | `docs/phases/phase4/phase4-grave-robber-skills-2026-10-18.md` + `grave-robber-skills.test.ts` + core-higher                                               |
| Occultist     | `docs/phases/phase4/phase4-occultist-skills-2026-10-18.md` + `occultist-skills.test.ts` + core-higher                                                     |
| Abomination   | `docs/phases/phase5/phase5-a6-abomination-skills-2026-10-31.md` + `abomination-skills.test.ts` + core-higher；变身卡双面                                  |

### 关键数据点

- **Jester**：Dirk Stab Ignores Guard + 自身 Pull 1（R-102）；Harvest / Slice Off 的 Bleed 层数与时序；
  Solo 目标 Stun + 自身 Buff/Pull；Battle Ballad 自身+目标 Buff。
- **Plague Doctor**：Noxious Blast Blight 4 + Debuff；Plague Grenade / Incision / Blinding Gas /
  Disorienting Blast 的 Blight/Bleed/Stun/Push-Pull；Battlefield Medicine 移除 Bleed/Blight + 治疗。
- **Grave Robber**：Lunge / Throw Dagger 条件伤害；Poison Dart Blight；Shadow Fade 自身 Buff+Push；
  Toxin Trickery 移除 Bleed/Blight + 队友 Buff。
- **Occultist**：Sacrificial Stab / Abyssal Artillery 对 Eldritch 条件伤害；Weakening Curse、
  Vulnerability Hex、Hands from the Abyss；Wyrd Reconstruction 的 Bleed + 治疗。
- **Abomination**：Manacles/Beast's Bile 目标状态；Absolution/Rake/Rage/Slam 的自身压力、治疗、
  位移与目标 Debuff 由 `abomination-skills.ts` **运行时合成 verified_***（A2 迁移候选）；
  变身卡 p220–222 为双面、`hero: null`，经 `skillBelongsToFormalHero` 归属 ABOMINATION。

### 结论与注意

- 105 张全部 `confirmed`（数据与既有记录/测试一致）。
- 与 A 方案有关的两处待办：
  1. Abomination 的若干效果目前不在 normalized `verified_*` 里，而是引擎模块运行时合成；
     A2 迁移时应改成数据注解，避免「规则在代码里」。
  2. Plague Doctor Battlefield Medicine、Jester Inspiring Tune 等 self heal/stress/remove
     仍靠文本/引擎回退；A1 审计时决定是否补 `verified_self_heal` / `verified_self_stress` 等字段。
- 本批无数据改动。

---

<!-- 来源：docs/reviews/man-at-arms-2026-11-23.md -->

## Man-at-Arms（h12）技能语义复核 — 2026-11-23

范围：`hero_skill:cove:h12:p232`–`p252`，共 21 张（7 技能 × I–III）。
依据：Q-176、Q-177、R-209、`docs/phases/phase7/phase7-hero-expansion-verification-2026-11-08.md`、
[Man-at-Arms II／III 技能回归](../../packages/engine/tests/shared/core/man-at-arms-higher-skills.test.ts)。

### 逐族结论

| 技能              | 数据                                                                    | 判定      |
| ----------------- | ----------------------------------------------------------------------- | --------- |
| Crush I–III       | 纯攻击；stats damage 10/7、14/9、16/11                                  | confirmed |
| Rampart I–III     | 目标 Stun 1t + Push 1/2/2；自身 Pull 1（文本解析）                      | confirmed |
| Bellow I–III      | 目标 Debuff 1/2/3t；stats 四枚 target_monster（R-209：同区域最多 4 人） | confirmed |
| Defender I–III    | 自身 Guard + Protection：I 1t/2t、II 2t/2t、III 2t/3t（Q-177 + R-209）  | confirmed |
| Retribution I–III | 自身 Mark 2t + Riposte：I 2t，II/III 3t（Q-176）                        | confirmed |
| Command I–III     | 自身与目标 Buff 2/2/3t（R-209）                                         | confirmed |
| Bolster I–III     | 自身与目标压力 −1；目标数按头行；III 射程 1 + 三枚 target_hero          | confirmed |

### 本次数据改动

无。Man-at-Arms 21 张与 Q-176 / Q-177 / R-209 一致；`Defender` 的 I 级
Guard 1t / Protection 2t 以 R-209 的修订为准（与卡面一致）。

### 注意

- Rampart 的 Push/Pull 是文本解析（`SHUFFLE_TEXT`），不额外建字段。
- Bellow 的「4 名敌人」由 stats 的四枚 `target_monster` 表达（R-209），不是四段独立效果。

---

<!-- 来源：docs/reviews/flagellant-2026-11-23.md -->

## Flagellant（h13）技能语义复核 — 2026-11-23

范围：`hero_skill:cove:h13:p253`–`p273`，共 21 张（7 技能 × I–III）。
依据：Q-172–Q-175、R-208、`docs/phases/phase7/phase7-hero-expansion-verification-2026-11-08.md`、
[h13-flagellant.test.ts](../../packages/data/tests/core/heroes/annotations/h13-flagellant.test.ts)。

### 逐族结论

| 技能                  | 数据                                                                                                        | 判定      |
| --------------------- | ----------------------------------------------------------------------------------------------------------- | --------- |
| Punish I–III          | 自身有流血/腐蚀时 +2 伤害（`verified_actor_damage_bonus`）；目标 Bleed 2/2/3、Dur 2/3/3，Debuff 1t（Q-172） | confirmed |
| Rain of Sorrows I–III | 条件伤害 +2/+3/+4；目标 Blight 3、Dur 2/3/4（R-208）                                                        | confirmed |
| Exsanguinate I–III    | 目标 Bleed 2/3/3、Dur 3/3/4；自身 Heal 3/5/7 + Debuff 1t（Q-174）                                           | confirmed |
| Reclaim I–III         | 自身 Bleed 1、Dur 3t；射程 0–1；L3 另有自身 Heal 5（R-208）                                                 | confirmed |
| Redeem I–III          | 友方治疗 + 同等自身治疗 + 自身 Debuff 1t（Q-174 / R-208）                                                   | confirmed |
| Suffer I–III          | 转移队友流血/腐蚀（`verified_bleed_blight_transfer`）；自身 Mark 2/2/1、Buff 2/3/4（Q-173 / R-208）         | confirmed |
| Endure I–III          | 自身与目标压力各 −1；射程 1/1–2/1–2，Acc 12/14/16，Crit 0/0/1（Q-175）                                      | confirmed |

### 本次数据改动

无。Flagellant 的 21 张在数据层与 Q-172–Q-175 / R-208 一致。

### 注意

- Endure I（p268）没有 `verified_range`，stats 印刷射程为 1；L2/L3 有注解。
  A1 审计时确认引擎是否把「无注解 + 射程 1」当作默认值，若需要显式化再补。
- Suffer 的 `{stress}` 与 `to the Flagellant.` 两行通过 `verified_effect_line_receipts`
  签收，属于「已核对但无独立效果」的行，不是缺口。

---

<!-- 来源：docs/reviews/leper-2026-11-23.md -->

## Leper（h14）技能语义复核 — 2026-11-23

范围：`hero_skill:warrens:h14:p274`–`p294`，共 21 张（7 技能 × I–III）。
依据：当前 `packages/data/normalized/corebox/hero_skill.json`、Kyries 既有审阅记录
（[docs/handoffs/HANDOFF-2026-11-08-hero-skill-verification.md](../handoffs/HANDOFF-2026-11-08-hero-skill-verification.md) §6、
`Q-163`–`Q-166`、`docs/phase7-leper-*.md`）。

> 本轮复核的是**数据与既有裁定是否一致**；没有重新查看卡图。
> 需要看图确认的项列在「待确认」里。

### 逐技能结论

| 技能             | 页面     | 数据现状                                                                                                                           | 判定                                                                      |
| ---------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Chop I–III       | p274–276 | 无 `effect_lines`；stats 为 range 1、Crit、damage 17/22/27、Acc、damage 12/15/18                                                   | confirmed（纯攻击）                                                       |
| Hew I–III        | p277–279 | 无 `effect_lines`；stats 为 range 1、双目标、Crit 0、damage 9/12/16                                                                | confirmed（纯攻击）                                                       |
| Purge I–III      | p280–282 | 自身 `Buff 2t`（已注解）；目标 `Push 2`；stats damage 11/14/19、Acc 9/10/11                                                        | confirmed；Push 由文本解析，A1 确认                                       |
| Revenge I–III    | p283–285 | 目标 `Mark 2/2/3t + Debuff 1/2/3t`（已注解）；stats 只有 Crit/Acc                                                                  | confirmed（无治疗；行首误 heal 已修）                                     |
| Withstand I–III  | p286–288 | 自身 `Protection 2/2/3t + Mark 2/1/1t`（已注解）；stats 为 `{range} Self`                                                          | confirmed                                                                 |
| Solemnity I–III  | p289–291 | 自身 `Heal 6/9/12`、`Stress -1`；stats 为 `{range} Self`                                                                           | confirmed；缺 `self_heal`/`self_stress` 字段，引擎文本回退，A1 决定是否补 |
| Intimidate I–III | p292–294 | 自身 `Mark 2/2/1t`（已注解）；`Ignores Protection` / `Ignores Guard`（文本）；目标 `Debuff 1/2/3t`（已注解）；stats damage 7/10/12 | confirmed；Ignores 由文本解析，A1 确认                                    |

### 机器标记的处理

`docs/reviews/hero-skills-2026-11-23.md` 会给所有 Leper 卡打标记，逐条处理如下：

- `empty-effect-lines`（Chop/Hew）：正常，纯攻击技能只印 stats 数值。
- `effect-heal-unannotated`（Solemnity）：数值在 `effect_lines`，引擎有文本回退；
  A1 审计决定是否补 `verified_self_heal` / `verified_self_stress`。
- `effect-status-unannotated`（Purge/Intimidate 的条件行）：`vs` / `Ignores` 是条件或防护文本，
  不是施加状态；不算缺口。

### Kyries 答复（2026-11-23）与处理

1. **Purge 的 Push 2**：已确认由 `hero-skill.ts` 的 `SHUFFLE_TEXT`（`^(Push|Pull) (\d+)$`）文本解析消费，
   不需要新增结构化字段。
2. **Withstand 的 `{range} Self`**：Kyries 确认「只对自身使用、只影响自身」；
   已在 h14 patch 里补 `verified_self_range: true`（引擎在 `hero-skill.ts` 用它判定自身射程）。
3. **Solemnity 的自身治疗/压力**：同 2，已补 `verified_self_heal`（6/9/12）与
   `verified_self_stress`（-1），不再依赖文本回退。
4. **Intimidate 的 Ignores Protection/Guard**：Kyries 确认没有遗漏，维持文本解析。

以上改动已重生成 `normalized`（6 张卡新增字段），`h14` / `warrens-skills` /
`leper-higher-skills` 测试通过。

### 下一步

按计划顺序继续：Antiquarian（h15）→ Flagellant（h13）→ 其余扩展 → 核心 11 人。
Musketeer 的复核改为 **pending**，等 Arbalest 核对通过后按 Q-185 同步。
每个英雄一个批次，追加到同一份矩阵，并各自留一份本格式的复核记录。

---

<!-- 来源：docs/reviews/antiquarian-2026-11-23.md -->

## Antiquarian（h15）技能语义复核 — 2026-11-23

范围：`hero_skill:warrens:h15:p295`–`p315`，共 21 张（7 技能 × I–III）。
依据：Q-167–Q-171、R-209、`docs/phases/phase7/phase7-hero-expansion-verification-2026-11-08.md`、
[warrens-antiquarian-higher.test.ts](../../packages/data/tests/core/heroes/annotations/h15-antiquarian.test.ts)。

### 逐族结论

| 技能                       | 数据                                                               | 判定                                  |
| -------------------------- | ------------------------------------------------------------------ | ------------------------------------- |
| Nervous Stab I–III         | 纯攻击，stats 与卡面一致                                           | confirmed                             |
| Festering Vapours I–III    | 目标 Blight 2/2/3、Dur 2/3/3，Debuff 1/2/2（R-209）                | confirmed                             |
| Get Down! I–III            | 自身 Buff 2/3/4 + 自身 Push（III 为 Push 1 or 2，Q-168）           | confirmed（补 `verified_self_range`） |
| Flashpowder I–III          | 目标 Stun 1/1/2 + Debuff 1/2/2（Q-167）                            | confirmed                             |
| Fortifying Vapours I–III   | 自身 Heal 1/2/4、自身 Buff 2/3/3、目标 Buff 2/3/3（Q-169 / R-209） | confirmed（补 `verified_self_heal`）  |
| Invigorating Vapours I–III | 队友 Buff 2/3/4、自身 Buff 2/2/3（Q-170 / R-209）                  | confirmed                             |
| Protect Me I–III           | 目标 Guard/Protection/Mark；II 3/2/2、III 3/3/1（Q-171）           | confirmed                             |

### 本次数据改动

- `Get Down!` p301–303：新增 `verified_self_range: true`（印刷头行 `{range} Self`，Q-168）。
- `Fortifying Vapours` p307–309：新增 `verified_self_heal`（1/2/4；Q-169 的自身治疗行）。

两处都是把卡面已确认的自身语义写成结构化字段，游戏效果不变；
重生成后 `hero_skill.json` 新增 6 个字段（18 行）。

### 注意

- Get Down! 的 Push 由 `hero-skill.ts` 的 `SHUFFLE_TEXT` / `shufflePushDistance` 解析（Q-168），
  不额外建字段。
- Invigorating Vapours 的「队友」通过 `target_hero` 头行 + target scope 表达，
  与 Q-170 一致；A1 审计时确认引擎按队友选目标。

---

<!-- 来源：docs/reviews/shieldbreaker-2026-11-23.md -->

## Shieldbreaker（h16）技能语义复核 — 2026-11-23

范围：`hero_skill:weald:h16:p316`–`p336`，共 21 张（7 技能 × I–III）。
依据：Q-181–Q-184、R-209、`docs/phases/phase7/phase7-hero-expansion-verification-2026-11-08.md`、
[h16-shieldbreaker.test.ts](../../packages/data/tests/core/heroes/annotations/h16-shieldbreaker.test.ts)。

### 逐族结论

| 技能               | 数据                                                                                         | 判定      |
| ------------------ | -------------------------------------------------------------------------------------------- | --------- |
| Pierce I–III       | 自身 Pull 1；目标 Ignores Protection（文本）；射程 2                                         | confirmed |
| Puncture I–III     | 自身 Pull 1；Ignores Guard；目标 Pull 1；L1 射程 2、L2/III 1–2（Q-183）                      | confirmed |
| Adder's Kiss I–III | 目标 Blight 2、Dur 2/3/3；自身 Push 1（R-209）                                               | confirmed |
| Impale I–III       | 自身 Push 1；目标 Debuff 1/2/2t；stats 四枚 target_monster（同区域最多 4 人，Q-181 + R-209） | confirmed |
| Expose I–III       | 自身 Push 1；目标 Debuff 1/2/2t                                                              | confirmed |
| Captivate I–III    | 对标记目标 +2/+4/+4；目标 Blight 2/3/3、Dur 2t（Q-182）                                      | confirmed |
| Serpent Sway I–III | I/II 自身 Protection 2/3t + Pull 1；III 另给 1 名队友 Protection 2t（射程 1，Q-184）         | confirmed |

### 本次数据改动

无。Shieldbreaker 21 张与 Q-181–Q-184 / R-209 一致。

### 注意

- Impale 的「4 名敌人」由 stats 的四枚 `target_monster` 表达；R-209 已取代 Q-181 的
  「收成单枚 target_monster」写法，当前数据以后者（R-209）为准。
- Pull / Push 走 `hero-skill.ts` 的文本解析，不额外建字段。

---

<!-- 来源：docs/reviews/houndmaster-2026-11-23.md -->

## Houndmaster（h17）技能语义复核 — 2026-11-23

范围：`hero_skill:weald:h17:p337`–`p357`，共 21 张（7 技能 × I–III）。
依据：Q-178–Q-180、R-206、R-209、`docs/phases/phase7/phase7-hero-expansion-verification-2026-11-08.md`、
[h17-houndmaster.test.ts](../../packages/data/tests/core/heroes/annotations/h17-houndmaster.test.ts)。

### 逐族结论

| 技能                 | 数据                                                                      | 判定      |
| -------------------- | ------------------------------------------------------------------------- | --------- |
| Hound's Rush I–III   | 自身 Buff 2/3/3t；目标 Bleed L1 1·3t、L2 2·2t、L3 2·3t（Q-178 + R-209）   | confirmed |
| Hound's Harry I–III  | 目标 Bleed 1/2/3、Dur 3/2/2；stats 四枚 target_monster（同区域最多 4 人） | confirmed |
| Target Whistle I–III | 射程 0–2；目标 Mark 2/3/3t + Debuff 1/2/3t（R-206）                       | confirmed |
| Cry Havoc I–III      | 射程 1；队友减压 −1；自身 −1/−1/−2；目标数 L1 2、L2/III 3（Q-179）        | confirmed |
| Guard Dog I–III      | 自身 Protection 2/3/4t；射程 Self                                         | confirmed |
| Lick Wounds I–III    | 目标 Self；自身 Heal 5/6/8（R-206）                                       | confirmed |
| Blackjack I–III      | 目标 Stun 1t（Q-180，非 Debuff）                                          | confirmed |

### 本次数据改动

无。Houndmaster 21 张与 Q-178–Q-180 / R-206 / R-209 一致。

### 注意

- Cry Havoc 的队友减压在数据里是 `verified_target_stress`（按选中的队友逐个结算），
  Q-179 写的是 `verified_allies_stress`。两者在引擎里的结算路径需要 A1 审计确认；
  如果引擎把 `allies_stress` 当作「全体队友」而 `target_stress` 只作用于选中目标，
  则应按 Q-179 改为 allies 语义。
- Hound's Rush 的 `1ff34c908b` 已按 Q-178 逐卡覆盖为 `self_effects`，不再出现在数据里。

---

<!-- 来源：docs/reviews/musketeer-2026-11-23.md -->

## Musketeer（h18）技能语义复核 — 2026-11-23

> **状态：pending**。Kyries 2026-11-23 确认：Musketeer 与 Arbalest 效果完全一致，
> 只有技能图标和技能名不同。因此 Musketeer **不单独判定**，等 Arbalest 核对通过后
> 按 Q-185 同步；本文记录的是同步前的对照核查。

范围：`hero_skill:musketeer:h18:p358`–`p378`，共 21 张（7 技能 × I–III）。
依据：Q-185 裁定（Musketeer 与 Arbalest 效果完全一致，仅图标与技能名不同）、
[musketeer-arbalest-parity.test.ts](../../packages/data/tests/core/heroes/musketeer-arbalest-parity.build.test.ts)。

### 方法

1. 逐族与 Arbalest 对照（Sniper Shot、Suppressive Fire、Sniper's Mark、Bola、Blindfire、
   Battlefield Bandage、Rallying Flare）。
2. 现有 parity 测试比较 `effect_lines` 签名与 `verified_*` 字段；
   本次额外用脚本比较了两边的**数值序列**（stats_line 与 effect_lines 里的数字），
   补上 parity 测试没有覆盖的 stats_line。
3. 结果：7 族 × 3 级，数值序列 **0 处差异**；差异只在图标（例如 Arbalest 用
   `damage_or_heal_combined_marker`，Musketeer 用 `heal`），符合 Q-185「仅图标不同」。

### 逐族结论

| Musketeer           | Arbalest 对照       | 数据                                                                           | 判定      |
| ------------------- | ------------------- | ------------------------------------------------------------------------------ | --------- |
| Aimed Shot I–III    | Sniper Shot         | 条件伤害 +3/+5/+9 vs marked；stats damage 9/6、12/8、16/10                     | confirmed |
| Smokescreen I–III   | Suppressive Fire    | 目标 Debuff 1/2/3t；射程 1–2；damage 4/2、6/3、7/4                             | confirmed |
| Call the Shot I–III | Sniper's Mark       | 目标 Mark 2/3/4t；Acc 10/11/12                                                 | confirmed |
| Buckshot I–III      | Bola                | 自身 Push 1/2/2、目标 Push 2；无 `verified_*`，与对照卡一致                    | confirmed |
| Sidearm I–III       | Blindfire           | 自身 Push 1/2/2；射程 0–2；damage 8/5、11/6、14/8                              | confirmed |
| Patch Up I–III      | Battlefield Bandage | 自身 Buff 2t；治疗 6/4、8/5、10/7                                              | confirmed |
| Skeet Shot I–III    | Rallying Flare      | 清除 stun/mark；目标 Monster Debuff 2t；`verified_rallying_flare` 与对照卡一致 | confirmed |

### 注意

- stats_line 的图标差异是裁定允许的（Q-185），不是错误；数值一致即可。
- Push / 清除状态 / Debuff 的结算路径与 Arbalest 共用，A1 审计时一并确认。
- 本轮同样没有重新查看卡图，证据是 Q-185 + parity 测试 + 数值对照。
