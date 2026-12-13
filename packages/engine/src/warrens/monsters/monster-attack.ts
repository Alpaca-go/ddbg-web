import { WARRENS_MONSTER_ATTACK_RULES } from "../../../../data/src/warrens/monsters/monster-rules";
import {
  SWINE_PRINCE_I_ATTACKS,
  SWINE_PRINCE_II_ATTACKS,
  SWINE_PRINCE_III_ATTACKS,
} from "../../../../data/src/warrens/bosses/swine-prince/swine-prince-attacks";
import {
  FLESH_I_ATTACKS,
  FLESH_II_ATTACKS,
  FLESH_III_ATTACKS,
} from "../../../../data/src/warrens/bosses/flesh/flesh-attacks";
import type { HeroSkillCardView, SkillSegment } from "../../core/heroes/hero-skill";
import { compileApprovedMonsterEffectPlan } from "../../shared/core/monster-effect-plan";
import type { MonsterCardView, MonsterSkillView } from "../../shared/core/monster-skill";
import { sameJsonValue } from "../../shared/core/stable-json";
import {
  VVULF_II_ATTACKS,
  VVULF_III_ATTACKS,
} from "../../../../data/src/warrens/bosses/vvulf/vvulf-higher";
import { VVULF_I_ATTACKS } from "../../../../data/src/warrens/bosses/vvulf/vvulf-attacks";

const attackRules = [
  ...WARRENS_MONSTER_ATTACK_RULES,
  ...SWINE_PRINCE_I_ATTACKS,
  ...SWINE_PRINCE_II_ATTACKS,
  ...SWINE_PRINCE_III_ATTACKS,
  ...FLESH_I_ATTACKS,
  ...FLESH_II_ATTACKS,
  ...FLESH_III_ATTACKS,
  ...VVULF_I_ATTACKS,
  ...VVULF_II_ATTACKS,
  ...VVULF_III_ATTACKS,
];

export function readWarrensMonsterAttack(monster: MonsterCardView, skill: MonsterSkillView) {
  const approved = attackRules.find(
    ({ cardId, slot }) => cardId === monster.id && slot === skill.slot,
  );
  const refuse = (reason: string) => ({ status: "refused" as const, reason });
  if (
    monster.verification.unverified ||
    !approved ||
    skill.name !== approved.name ||
    skill.target !== approved.target ||
    !sameJsonValue(skill.rules?.warrensAttack, approved)
  )
    return refuse("Warrens 技能缺少匹配的核准攻击规则");

  const { acc, crit, criticalDamage, damage, range, targets, effects } = approved;
  if (
    acc === undefined ||
    crit === undefined ||
    criticalDamage === undefined ||
    damage === undefined ||
    range === undefined ||
    targets === undefined
  )
    return refuse("Warrens 技能缺少攻击或目标参数");

  const rangeIcon = { key: "range", naming: "confirmed" };
  const icon = (key: string): SkillSegment => ({
    type: "icon",
    icon: { key, naming: "confirmed" },
  });
  const view: HeroSkillCardView = {
    id: `${monster.id}:skill${skill.slot}`,
    hero: null,
    verification: monster.verification,
    printed_labels: [
      { label: "Crit", value: crit },
      { label: "Acc", value: acc },
    ],
    unlabeled_numbers: [
      { numeric: criticalDamage, anchor: { type: "printed_label", label: "Crit" } },
      { numeric: damage, anchor: { type: "printed_label", label: "Acc" } },
      { numeric: range, anchor: { type: "beside_icon", left_icon: rangeIcon, inside_icon: null } },
    ],
    stats_line: [
      icon("damage"),
      icon("range"),
      ...Array.from({ length: targets }, () => icon("target_hero")),
    ],
    effect_lines: [],
  };
  return compileApprovedMonsterEffectPlan(view, effects ?? []);
}
