import printed from "../../../../normalized/extension/warrens/swine_prince_i.json";
import type { MonsterEffectPlan } from "../../../shared/monsters/monster-effects";
import { warrensMonsterAttackSchema } from "../../monsters/monster-rules";
import { warrensSwinePrinceIContentSchema } from "./swine-prince";
import { swinePrinceIIContent, swinePrinceIIIContent } from "./swine-prince-higher";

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
      throw new Error(`未核准的 Swine Prince／Wilbur 攻击效果：${effect.kind}`);
  }
}

function buildSwinePrinceAttacks(faces: typeof swinePrinceIContent.faces) {
  return faces.flatMap((face) =>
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
}

export const SWINE_PRINCE_I_ATTACKS = buildSwinePrinceAttacks(swinePrinceIContent.faces);
export const SWINE_PRINCE_II_ATTACKS = buildSwinePrinceAttacks(swinePrinceIIContent.faces);
export const SWINE_PRINCE_III_ATTACKS = buildSwinePrinceAttacks(swinePrinceIIIContent.faces);
