import type { z } from "zod";
import { warrensMonsterAttackSchema } from "../../monsters/monster-rules";
import { vvulfIContent, type vvulfFaceSchema } from "./vvulf";

export function buildVvulfAttacks(face: z.infer<typeof vvulfFaceSchema>) {
  return face.skills.flatMap((skill) =>
    skill.slot === 2
      ? []
      : [
          warrensMonsterAttackSchema.parse({
            cardId: face.rawId,
            slot: skill.slot,
            name: skill.name,
            target: "Crowded",
            crit: skill.crit,
            criticalDamage: skill.critDamage,
            acc: skill.accuracy,
            damage: skill.damage,
            range: skill.range,
            targets: skill.maxTargets,
            effects: skill.effects.map((effect) =>
              effect.kind === "stress"
                ? { type: "stress", scope: "target", amount: effect.amount }
                : { type: "status", scope: "target", kind: effect.kind, duration: effect.duration },
            ),
          }),
        ],
  );
}

export const VVULF_I_ATTACKS = buildVvulfAttacks(vvulfIContent.faces[0]);
