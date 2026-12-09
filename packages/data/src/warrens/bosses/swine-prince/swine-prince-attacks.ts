import printed from "../../../../normalized/extension/warrens/swine_prince_i.json";
import type { MonsterEffectPlan } from "../../../shared/monsters/monster-effects";
import { warrensMonsterAttackSchema } from "../../monsters/monster-rules";
import { warrensSwinePrinceIContentSchema } from "./swine-prince";

export const swinePrinceIContent = warrensSwinePrinceIContentSchema.parse(printed);

const targets = {
  closest: "Closest",
  markedClosest: "Marked -> Closest",
  mostWounded: "Most Wounded",
  crowded: "Crowded",
} as const;

type PrintedEffect =
  (typeof swinePrinceIContent.faces)[number]["skills"][number]["effects"][number];

function attackEffect(effect: PrintedEffect): MonsterEffectPlan["effects"][number] {
  switch (effect.kind) {
    case "selfPush":
      return { type: "shuffle", scope: "self", direction: "push", distance: effect.distance };
    case "damageBonusVsMarked":
      return { type: "damageBonus", condition: "marked", amount: effect.amount };
    case "mark":
      return { type: "status", scope: "target", kind: "mark", duration: effect.duration };
    default:
      throw new Error(`未核准的 Swine Prince I／Wilbur 攻击效果：${effect.kind}`);
  }
}

/** Swine Prince 大型怪物正面 p5，Wilbur 中型怪物正面 p20。 */
export const SWINE_PRINCE_I_ATTACKS = swinePrinceIContent.faces.flatMap((face) =>
  face.skills.map((skill) =>
    warrensMonsterAttackSchema.parse({
      cardId: face.rawId,
      slot: skill.slot,
      name: skill.name,
      target: targets[skill.target],
      crit: skill.crit,
      criticalDamage: skill.critDamage,
      acc: skill.accuracy,
      damage: skill.damage,
      range: skill.range,
      targets: skill.maxTargets,
      ...(skill.effects.length ? { effects: skill.effects.map(attackEffect) } : {}),
    }),
  ),
);
