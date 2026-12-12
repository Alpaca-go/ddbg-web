import {
  CORE_MONSTER_ATTACKS,
  coreMonsterAttackSchema,
} from "../../../../data/src/core/monsters/monster-attacks";
import type { CoreMonsterAttack } from "../../../../data/src/core/monsters/monster-attacks";
import {
  CORE_MONSTER_NO_ACC,
  WICKED_SURGE,
  coreMonsterNoAccSchema,
  type CoreMonsterNoAcc,
} from "../../../../data/src/core/monsters/monster-no-acc";
import { BURN_THE_HERETIC, isPyreCard } from "../../../../data/src/core/bosses/fanatic/pyre";
import { WEALD_MONSTER_ATTACK_RULES } from "../../../../data/src/weald/monsters/monster-rules";
import {
  needsHeroSkillShuffleChoice,
  resolveMonsterAttackEffects,
} from "../../core/heroes/hero-skill";
import type { MonsterStanceGroup } from "./monster-stance";
import { sameJsonValue } from "./stable-json";
import {
  monsterEffectPlanSchema,
  type MonsterEffectPlan,
} from "../../../../data/src/shared/monsters/monster-effects";
import { compileApprovedMonsterEffectPlan, compileMonsterEffectPlan } from "./monster-effect-plan";
import { readWealdMonsterAttack } from "../../weald/monsters/monster-attack";
import { readWarrensMonsterAttack } from "../../warrens/monsters/monster-attack";
import type { WarrensMonsterAttack } from "../../../../data/src/warrens/monsters/monster-rules";
import type { WealdMonsterAttack } from "../../../../data/src/weald/monsters/monster-rules";
import { readLegacyNecromancerSkill } from "../../core/bosses/necromancer/necromancer-i-skill";
import { readHagIIntoPotAttack } from "../../weald/bosses/monster-action";
import type {
  HeroSkillCardView,
  HeroSkillResolution,
  SkillActorState,
  SkillCombatState,
  SkillSegment,
  SkillTargetState,
  SkillHealthEffect,
  SkillEffectsResolution,
  SkillRules,
} from "../../core/heroes/hero-skill";

/** 只读规范化怪物技能；不从 footer_lines 推断可用姿态、选招骰表或 AI。 */
/** 清除编译产物里的效果字段，保留射程 / 目标头 / 目标数等静态规则。 */
function rulesWithoutCompiledEffects(rules: SkillRules | undefined): SkillRules {
  const {
    statuses: _statuses,
    damage: _damage,
    self: _self,
    target,
    receipts: _receipts,
    transfer: _transfer,
    alliesStress: _alliesStress,
    rallyingFlare: _rallyingFlare,
    ...rest
  } = rules ?? {};
  void _statuses;
  void _damage;
  void _self;
  void _receipts;
  void _transfer;
  void _alliesStress;
  void _rallyingFlare;
  return { ...rest, ...(target?.header ? { target: { header: target.header } } : {}) };
}

export type MonsterSkillView = Pick<
  HeroSkillCardView,
  "printed_labels" | "unlabeled_numbers" | "effect_lines"
> & {
  readonly slot: number;
  readonly name?: string;
  /** 规则命名空间；effect plan / Weald 攻击都放在 rules 下。 */
  readonly rules?: SkillRules & {
    readonly effects?: MonsterEffectPlan;
    readonly afterAttackSelfWounds?: number;
    readonly wealdAttack?: WealdMonsterAttack;
    readonly warrensAttack?: WarrensMonsterAttack;
    readonly coreAttack?: CoreMonsterAttack;
    readonly coreNoAcc?: CoreMonsterNoAcc;
  };
  /** 专属入锅效果；未印刷伤害不得补成普通攻击数字。 */
  readonly hagIntoPot?: true;
  /** Nest 在场时的飞行／治疗细则尚未核准，不按 Self Push 结算。 */
  readonly shriekerNestFlight?: true;
  readonly shriekerFlight?: true;
  /** 规范化目标优先级文字；缺失时自动目标选择拒绝。 */
  readonly target?: string | null;
  readonly lines: readonly (readonly SkillSegment[])[];
};

export function monsterSkillTarget(skill: MonsterSkillView | undefined): string | null {
  return (
    skill?.rules?.coreAttack?.target ?? skill?.rules?.coreNoAcc?.target ?? skill?.target ?? null
  );
}

export type MonsterCardView = {
  readonly immuneToTargetConditions?: true;
  readonly type_position_tags?: readonly string[];
  readonly id: string;
  readonly life: number;
  readonly header_unlabeled_numbers?: HeroSkillCardView["unlabeled_numbers"];
  readonly verification: { readonly unverified: boolean };
  readonly skills: readonly MonsterSkillView[];
  /** 只接收已核实分组；旧卡缺失时选招函数拒绝，不解析 footer_lines。 */
  readonly stanceGroups?: readonly MonsterStanceGroup[];
  /** 只读获批 Speed；缺失不补默认值。 */
  readonly speed?: number;
  readonly dodge?: number;
  readonly innateProtection?: boolean;
  readonly resistances?: readonly { readonly key: string | null; readonly naming: string }[];
  readonly immunities?: readonly { readonly key: string | null; readonly naming: string }[];
  /** A2 单元 8：已冻结的抗性 / 免疫规则；缺失时回退到上面的图标。 */
  readonly rules?: {
    readonly resistances?: readonly string[];
    readonly immunities?: readonly string[];
    readonly shuffleResist?: boolean;
    readonly shuffleImmune?: boolean;
  };
};

/** 调用方已选定一个英雄目标；英雄 Life / 死门尚未接入。 */
export type MonsterCombatState = Pick<
  SkillCombatState,
  | "trinketScope"
  | "target"
  | "untargetedHeroesBesideTarget"
  | "shuffleChoice"
  | "targetAreaLower"
  | "light"
  | "targetsInArea"
  | "ownEffectsApplied"
  | "effectLight"
  | "roomAccuracyBonus"
> & {
  readonly actor: Omit<SkillActorState, "stress" | "form" | "stance"> &
    Pick<SkillTargetState, "shuffleResist">;
  readonly areaDistance: number;
  readonly guardedHeroOmitted?: boolean;
  /** 迫近威胁对英雄攻击的 flat 伤害加值（Beast / Eldritch）；由运行时从 `activeBossThreatScriptId` 合并。 */
  readonly threatFlatDamageBonus?: number;
  readonly roomDamageBonus?: number;
  /** Stygian 下 Boss 技能 +1 Crit。 */
  readonly stygianBossCrit?: boolean;
  readonly questMonsterCritBonus?: number;
};

export type MonsterSkillResolution = {
  readonly monsterId: string;
  readonly skillSlot: number;
} & (
  | { readonly status: "refused"; readonly reason: string }
  | {
      readonly status: "resolved";
      readonly actorDead: boolean;
      readonly resolution: HeroSkillResolution;
    }
);

/** 与技能结算共享已命名的位移行解析器，不从 null 数字创建选择。 */
export function needsMonsterSkillShuffleChoice(monster: MonsterCardView, slot: number): boolean {
  const skill = monster.skills.find((entry) => entry.slot === slot);
  if (isPyreCard(monster.id)) return false;
  if (skill?.rules?.coreAttack !== undefined || skill?.rules?.coreNoAcc !== undefined) return false;
  if (skill?.rules?.warrensAttack) {
    const attack = readWarrensMonsterAttack(monster, skill);
    return attack.status === "ready" && needsHeroSkillShuffleChoice(attack.view);
  }
  const wealdAttack = skill?.rules?.wealdAttack;
  if (wealdAttack) {
    const attack = readWealdMonsterAttack(monster, skill!);
    return attack.status === "ready" && needsHeroSkillShuffleChoice(attack.view);
  }
  return (
    skill !== undefined &&
    needsHeroSkillShuffleChoice({
      ...skill,
      id: `${monster.id}:skill${slot}`,
      hero: null,
      verification: monster.verification,
      stats_line: [],
    })
  );
}

function lineKey(line: readonly SkillSegment[]): string {
  return JSON.stringify(
    line.map((segment) =>
      segment.type === "text"
        ? ["text", segment.text]
        : ["icon", segment.icon.key, segment.icon.naming],
    ),
  );
}

export function readCoreMonsterNoAcc(card: MonsterCardView, slot: number) {
  const skills = card.skills.filter((skill) => skill.slot === slot);
  const skill = skills[0];
  const approved = CORE_MONSTER_NO_ACC.find((entry) => entry.id === card.id && entry.slot === slot);
  if (
    !approved ||
    card.verification.unverified ||
    skills.length !== 1 ||
    !skill ||
    skill.name !== approved.skill ||
    skill.rules?.coreAttack !== undefined
  )
    return;
  const rule = coreMonsterNoAccSchema.safeParse(skill.rules?.coreNoAcc);
  const effects = monsterEffectPlanSchema.optional().safeParse(skill.rules?.effects);
  if (
    rule.success &&
    effects.success &&
    sameJsonValue(rule.data, approved.rule) &&
    sameJsonValue(effects.data?.effects, approved.effects)
  )
    return approved;
}

/** 排除效果框后复用同一份攻击 / 目标图标视图，移动不另猜版面。 */
export function readMonsterAttackView(
  monster: MonsterCardView,
  skillSlot: number,
):
  | {
      readonly status: "ready";
      readonly view: HeroSkillCardView;
      readonly noAttackRoll?: true;
      readonly selfLight?: number;
      readonly targetLight?: number;
      readonly necromancerSummon?: true;
      readonly hagIntoPot?: true;
      readonly wealdSummon?: { readonly cardId: string; readonly count: 1 };
    }
  | { readonly status: "refused"; readonly reason: string } {
  const matches = monster.skills.filter((skill) => skill.slot === skillSlot);
  if (matches.length !== 1) return { status: "refused", reason: "怪物卡没有唯一对应的技能编号" };
  const skill = matches[0]!;
  if (isPyreCard(monster.id)) {
    const rule = BURN_THE_HERETIC;
    if (monster.verification.unverified || skill.slot !== rule.slot || skill.target !== rule.target)
      return { status: "refused", reason: "Pyre 缺少核准的自动命中规则" };
    return {
      status: "ready",
      view: {
        id: `${monster.id}:skill${rule.slot}`,
        hero: null,
        verification: monster.verification,
        printed_labels: [],
        unlabeled_numbers: [
          {
            text: String(rule.range),
            numeric: rule.range,
            anchor: {
              type: "beside_icon",
              left_icon: { key: "range", naming: "confirmed" },
              inside_icon: null,
            },
          },
        ],
        stats_line: Array.from({ length: rule.heroTargets }, () => ({
          type: "icon",
          icon: { key: "target_hero", naming: "confirmed" },
        })),
        effect_lines: [],
      },
    };
  }
  const wealdAttack = skill.rules?.wealdAttack;
  const effectsPlan = skill.rules?.effects;
  if (skill.shriekerNestFlight)
    return {
      status: "refused",
      reason: "Call the Murder：Nest 在场的飞行与治疗细则待裁定",
    };
  if (skill.hagIntoPot) return readHagIIntoPotAttack(monster, skill);
  if (skill.rules?.warrensAttack) return readWarrensMonsterAttack(monster, skill);
  if (
    wealdAttack !== undefined ||
    WEALD_MONSTER_ATTACK_RULES.some(({ cardId }) => cardId === monster.id)
  )
    return readWealdMonsterAttack(monster, skill);
  if (skill.rules?.coreNoAcc !== undefined) {
    const approved = readCoreMonsterNoAcc(monster, skillSlot);
    if (!approved) return { status: "refused", reason: "核心怪物缺少核准的无骰技能规则" };
    const { rule, effects } = approved;
    if (rule.side === "summon") return { status: "refused", reason: "召唤技能由遭遇专用命令结算" };
    const icon = (key: string): SkillSegment => ({
      type: "icon",
      icon: { key, naming: "confirmed" },
    });
    const view: HeroSkillCardView = {
      id: `${monster.id}:skill${skillSlot}`,
      hero: null,
      verification: monster.verification,
      ...(rule.side === "self" && { target: "Self" as const }),
      printed_labels: [],
      unlabeled_numbers:
        rule.side === "self"
          ? []
          : [
              {
                numeric: rule.range,
                anchor: {
                  type: "beside_icon",
                  left_icon: { key: "range", naming: "confirmed" },
                  inside_icon: null,
                },
              },
            ],
      stats_line:
        rule.side === "self"
          ? []
          : [
              icon("range"),
              ...(rule.side === "hero"
                ? Array.from({ length: rule.targets }, () => icon("target_hero"))
                : [icon("target_monster")]),
            ],
      effect_lines: [],
    };
    if (!effects) return { status: "ready", view };
    const compiled = compileApprovedMonsterEffectPlan(view, effects);
    return compiled.status === "ready" && rule.side === "hero"
      ? { ...compiled, noAttackRoll: true }
      : compiled;
  }
  if (skill.rules?.coreAttack !== undefined) {
    const checked = coreMonsterAttackSchema.safeParse(skill.rules.coreAttack);
    const approved = CORE_MONSTER_ATTACKS.find(
      ({ id, slot }) => id === monster.id && slot === skillSlot,
    );
    if (
      !checked.success ||
      monster.verification.unverified ||
      !approved ||
      skill.name !== approved.skill ||
      !sameJsonValue(checked.data, approved.attack)
    )
      return { status: "refused", reason: "核心怪物缺少核准攻击参数" };
    const checkedEffects = monsterEffectPlanSchema.optional().safeParse(effectsPlan);
    if (!checkedEffects.success || !sameJsonValue(checkedEffects.data?.effects, approved.effects))
      return { status: "refused", reason: "核心怪物缺少核准效果参数" };
    const { acc } = checked.data;
    const targeting = checked.data.target === "Special" ? undefined : checked.data;
    const interval =
      targeting?.rangeMinimum === undefined
        ? undefined
        : { min: targeting.rangeMinimum, max: targeting.range, source: "print_front" as const };
    const damage = "crit" in checked.data ? checked.data : undefined;
    const icon = (key: string): SkillSegment => ({
      type: "icon",
      icon: { key, naming: "confirmed" },
    });
    const view: HeroSkillCardView = {
      id: monster.id + ":skill" + skillSlot,
      hero: null,
      ...(!targeting && { target: "Special" }),
      ...(interval && { rules: { range: interval } }),
      verification: monster.verification,
      printed_labels: [
        ...(damage ? [{ label: "Crit" as const, value: damage.crit }] : []),
        { label: "Acc", value: acc },
      ],
      unlabeled_numbers: [
        ...(damage
          ? [
              {
                numeric: damage.criticalDamage,
                anchor: { type: "printed_label" as const, label: "Crit" },
              },
              { numeric: damage.damage, anchor: { type: "printed_label" as const, label: "Acc" } },
            ]
          : []),
        ...(targeting
          ? [
              {
                numeric: interval ? null : targeting.range,
                ...(interval && { text: `${interval.min}-${interval.max}` }),
                anchor: {
                  type: "beside_icon" as const,
                  left_icon: { key: "range", naming: "confirmed" },
                  inside_icon: null,
                },
              },
            ]
          : []),
      ],
      stats_line: [
        ...(damage ? [icon("damage")] : []),
        ...(targeting
          ? [icon("range"), ...Array.from({ length: targeting.targets }, () => icon("target_hero"))]
          : []),
      ],
      effect_lines: [],
    };
    const compiled = checkedEffects.data
      ? compileApprovedMonsterEffectPlan(view, checkedEffects.data.effects)
      : { status: "ready" as const, view };
    return checked.data.summonOnHit === "targetArea" && compiled.status === "ready"
      ? { ...compiled, necromancerSummon: true }
      : compiled;
  }
  const excluded = new Set<number>();
  for (const effectLine of skill.effect_lines) {
    const key = lineKey(effectLine);
    const indices = skill.lines.flatMap((line, index) => (lineKey(line) === key ? [index] : []));
    if (indices.length !== 1 || excluded.has(indices[0]!))
      return {
        status: "refused",
        reason: "怪物效果行不能唯一对应原始技能行，拒绝猜测版面",
      };
    excluded.add(indices[0]!);
  }
  const view: HeroSkillCardView = {
    ...skill,
    id: `${monster.id}:skill${skillSlot}`,
    hero: null,
    verification: monster.verification,
    stats_line: skill.lines.flatMap((line, index) => (excluded.has(index) ? [] : [...line])),
  };
  const necromancer = readLegacyNecromancerSkill(view);
  if (necromancer) return { status: "ready", view: necromancer, necromancerSummon: true };
  if (!effectsPlan) return { status: "ready", view };
  const compiled = compileMonsterEffectPlan(view, effectsPlan);
  // 旧目录的 Wicked Surge 已核准即时结算，读档仍沿用原技能识别。
  return compiled.status === "ready" &&
    monster.id === WICKED_SURGE.id &&
    skillSlot === WICKED_SURGE.slot
    ? { ...compiled, noAttackRoll: true }
    : compiled;
}

/**
 * 规则书 §6.5。
 * 已选怪物技能对一个已选英雄的纯结算。roll 由调用方的种子 RNG 提供。
 * 怪物 lines 包含效果框：逐行核对后移除 effect_lines，避免把效果里的目标图标
 * 当成攻击目标。数字仍只读规范化 numeric；null / 未核实值不补。
 * 位移只返回意图。该结果不代表已执行 AI、完整多目标技能或英雄死亡检查。
 */
export function resolveMonsterSkill(
  monster: MonsterCardView,
  skillSlot: number,
  combat: MonsterCombatState,
  roll: number,
): MonsterSkillResolution {
  return resolveMonsterSkillInternal(monster, skillSlot, combat, roll);
}

/** 怪物技能与英雄技能输出同一种有序生命效果；仍保留全部已有拒绝门。 */
export function resolveMonsterSkillEffects(
  monster: MonsterCardView,
  skillSlot: number,
  combat: MonsterCombatState,
  roll: number,
): MonsterSkillResolution & {
  readonly healthEffects: readonly SkillHealthEffect[];
  readonly own?: SkillEffectsResolution;
} {
  const result = resolveMonsterSkillInternal(monster, skillSlot, combat, roll, true);
  return { ...result, healthEffects: result.healthEffects ?? [] };
}

function resolveMonsterSkillInternal(
  monster: MonsterCardView,
  skillSlot: number,
  combat: MonsterCombatState,
  roll: number,
  includeHealthEffects = false,
): MonsterSkillResolution & {
  readonly healthEffects?: readonly SkillHealthEffect[];
  readonly own?: SkillEffectsResolution;
} {
  const refused = (reason: string): MonsterSkillResolution => ({
    monsterId: monster.id,
    skillSlot,
    status: "refused",
    reason,
  });
  if (monster.verification.unverified) return refused("未验证的怪物卡不结算");
  if (!Number.isInteger(monster.life) || monster.life < 1) {
    return refused("怪物 Life 必须是规范化卡上的正整数");
  }
  if (!Number.isInteger(skillSlot) || skillSlot < 1 || skillSlot > 3) {
    return refused("怪物技能编号必须是 1 到 3 的整数");
  }
  const matches = monster.skills.filter((skill) => skill.slot === skillSlot);
  if (matches.length !== 1) return refused("怪物卡没有唯一对应的技能编号");
  const skillPlan = matches[0]!.rules?.effects;
  const coreAttack = matches[0]!.rules?.coreAttack;
  if (combat.actor === undefined || "stress" in combat.actor) {
    return refused("必须提供怪物使用者，怪物没有压力轨");
  }
  if (combat.actor.wounds >= monster.life) return refused("死亡的怪物不能使用技能");
  if (combat.actor.shuffleResist !== undefined && typeof combat.actor.shuffleResist !== "boolean")
    return refused("怪物 Shuffle 抗性必须是已核实的布尔值");
  if (combat.target.side !== "hero" || combat.target.id === combat.actor.id) {
    return refused("当前怪物攻击只结算另一名英雄目标");
  }
  if (combat.areaDistance === undefined) return refused("必须提供已选目标区域的距离");
  if (combat.target.stress === undefined) return refused("必须提供英雄目标的压力");

  const attack = readMonsterAttackView(monster, skillSlot);
  if (attack.status === "refused") return refused(attack.reason);
  const ordered =
    (coreAttack &&
      "targetEffectOrder" in coreAttack &&
      coreAttack.targetEffectOrder === "afterAllAttacks") ||
    (coreAttack === undefined &&
      monster.id === "monster_large:p003" &&
      skillSlot === 3 &&
      skillPlan?.signatures[0] === "{target_effects}{light}-1,{stress}+2,{disease}");
  let view = attack.view;
  let orderedTargetEffects: HeroSkillResolution["orderedMonsterTargetEffects"];
  if (ordered) {
    const light = attack.targetLight;
    const stress = view.rules?.target?.stress?.amount;
    if (!light || !stress || !view.targetDisease)
      return refused("逐目标结算缺少降光、压力或疾病效果");
    orderedTargetEffects = { light, stress };
    view = {
      ...view,
      effect_lines: [],
      rules: rulesWithoutCompiledEffects(view.rules),
    };
  }
  const bossAccOnlyCardIds = new Set([
    "monster_large:p014",
    "monster_large:p015",
    "monster_large:p016",
    "monster_large:p017",
    "monster_large:p018",
    "monster_large:p020",
  ]);
  const bossAccOnlyEffectHold =
    bossAccOnlyCardIds.has(monster.id) && skillSlot >= 1 && skillSlot <= 3 && !skillPlan;
  if (bossAccOnlyEffectHold) {
    const { targetDisease: _disease, ...base } = view;
    void _disease;
    view = {
      ...base,
      effect_lines: [],
      rules: rulesWithoutCompiledEffects(view.rules),
    };
  }
  const stats = view.stats_line!;
  if (
    !stats.some(
      (segment) =>
        segment.type === "icon" &&
        segment.icon.key === "damage" &&
        ["confirmed", "confirmed_rulebook"].includes(segment.icon.naming),
    ) &&
    !(attack.necromancerSummon && skillSlot === 3) &&
    !attack.hagIntoPot &&
    !(
      // Crone 的纯效果技能无 Acc／伤害栏。
      monster.id === "monster_medium:weald:p015" &&
      skillSlot === 3 &&
      skillPlan?.effects.length === 2 &&
      skillPlan?.effects[0]?.type === "stress" &&
      skillPlan?.effects[1]?.type === "light"
    ) &&
    !attack.noAttackRoll &&
    !(coreAttack && !("crit" in coreAttack)) &&
    !(
      coreAttack === undefined &&
      monster.id === "monster_medium:p086" &&
      skillSlot === 3 &&
      skillPlan?.effects.every((e) => e.type === "stress")
    ) &&
    !(
      // White Cell Stalk · Teleport 印刷行只有 +2 压力，落点由专用运行时处理。
      monster.id === "monster_medium:p104" &&
      skillSlot === 3 &&
      skillPlan?.effects.every((e) => e.type === "stress")
    )
  ) {
    return refused("当前怪物攻击需要已命名的 damage，支援与纯状态技能尚未接入");
  }
  const effects = resolveMonsterAttackEffects(
    view,
    {
      actor: combat.actor,
      ...(combat.trinketScope ? { trinketScope: combat.trinketScope } : {}),
      target: combat.target,
      areaDistance: combat.areaDistance,
      targetsInArea: combat.targetsInArea ?? 1,
      ...(combat.roomDamageBonus ? { roomDamageBonus: combat.roomDamageBonus } : {}),
      ...(combat.roomAccuracyBonus ? { roomAccuracyBonus: combat.roomAccuracyBonus } : {}),
      ...(combat.questMonsterCritBonus
        ? { questMonsterCritBonus: combat.questMonsterCritBonus }
        : {}),
      ...(combat.light === undefined ? {} : { light: combat.light }),
      ...(combat.ownEffectsApplied ? { ownEffectsApplied: true as const } : {}),
      ...(combat.effectLight === undefined ? {} : { effectLight: combat.effectLight }),
      ...(combat.targetAreaLower === undefined ? {} : { targetAreaLower: combat.targetAreaLower }),
      ...(combat.guardedHeroOmitted === undefined
        ? {}
        : { guardedEnemyOmitted: combat.guardedHeroOmitted }),
      ...(combat.shuffleChoice === undefined ? {} : { shuffleChoice: combat.shuffleChoice }),
      ...(combat.untargetedHeroesBesideTarget === undefined
        ? {}
        : { untargetedHeroesBesideTarget: combat.untargetedHeroesBesideTarget }),
    },
    roll,
  );
  const baseResolution = effects.resolution;
  const resolution =
    baseResolution.status === "refused"
      ? baseResolution
      : {
          ...baseResolution,
          ...(view.targetDisease && baseResolution.outcome !== "miss"
            ? { targetDisease: true as const }
            : {}),
          ...(view.targetNegativeQuirk && baseResolution.outcome !== "miss"
            ? { targetNegativeQuirk: view.targetNegativeQuirk }
            : {}),
          ...(orderedTargetEffects && baseResolution.outcome !== "miss"
            ? { orderedMonsterTargetEffects: orderedTargetEffects }
            : {}),
          actorLightDelta:
            (baseResolution.actorLightDelta ?? 0) +
            (combat.ownEffectsApplied ? 0 : (attack.selfLight ?? 0)),
          targetLightDelta:
            (baseResolution.targetLightDelta ?? 0) +
            (ordered || baseResolution.outcome === "miss" ? 0 : (attack.targetLight ?? 0)),
        };
  if (resolution.status === "refused") return refused(resolution.reason!);
  const threatBonus = combat.threatFlatDamageBonus ?? 0;
  const healthEffects =
    includeHealthEffects && threatBonus > 0 && effects.healthEffects?.length
      ? effects.healthEffects.map((entry) => {
          if (
            entry.source !== "attack" ||
            entry.side !== "hero" ||
            entry.effect.type !== "wounds"
          ) {
            return entry;
          }
          const [first, ...rest] = entry.effect.amounts;
          if (first === undefined) return entry;
          return {
            ...entry,
            effect: { type: "wounds" as const, amounts: [first + threatBonus, ...rest] },
          };
        })
      : effects.healthEffects;
  return {
    monsterId: monster.id,
    skillSlot,
    status: "resolved",
    actorDead: resolution.actorWounds !== null && resolution.actorWounds >= monster.life,
    ...(includeHealthEffects
      ? {
          healthEffects: healthEffects,
          ...(effects.own
            ? {
                own: {
                  ...effects.own,
                  resolution: {
                    ...effects.own.resolution,
                    actorLightDelta:
                      (effects.own.resolution.actorLightDelta ?? 0) + (attack.selfLight ?? 0),
                  },
                },
              }
            : {}),
        }
      : {}),
    // 只有英雄能忽略自身抗性；怪物自身位移仍少移 1。
    resolution:
      combat.actor.shuffleResist && resolution.actorShuffle
        ? {
            ...resolution,
            actorShuffle: {
              ...resolution.actorShuffle,
              distance: Math.max(0, resolution.actorShuffle.distance - 1),
            },
          }
        : resolution,
  };
}
