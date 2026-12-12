import printed from "../../../../normalized/extension/warrens/flesh_i.json";
import { warrensMonsterAttackSchema } from "../../monsters/monster-rules";
import { fleshIIContent, fleshIIIContent } from "./flesh-higher";
import { warrensFleshIContentSchema } from "./flesh";

export const fleshIContent = warrensFleshIContentSchema.parse(printed);

const targets = {
  closest: "Closest",
  mostStressed: "Most Stressed",
  furthest: "Furthest",
} as const;

function buildFleshAttacks(faces: typeof fleshIContent.faces) {
  return faces.flatMap((face) =>
    face.skills.flatMap((skill) =>
      skill.rollKind === "damage"
        ? [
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
              effects: skill.effects.map(({ kind, ...values }) => ({
                type: "status",
                scope: "target",
                kind,
                ...values,
              })),
            }),
          ]
        : [],
    ),
  );
}

export const FLESH_I_ATTACKS = buildFleshAttacks(fleshIContent.faces);
export const FLESH_II_ATTACKS = buildFleshAttacks(fleshIIContent.faces);
export const FLESH_III_ATTACKS = buildFleshAttacks(fleshIIIContent.faces);
