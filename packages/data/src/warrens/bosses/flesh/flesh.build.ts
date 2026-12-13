import fleshIPrinted from "../../../../normalized/extension/warrens/flesh_i.json";
import { warrensFleshIContentSchema } from "./flesh";
import { warrensFleshHigherContentSchema } from "./flesh-higher";

export function buildWarrensFleshIContent() {
  return warrensFleshIContentSchema.parse(fleshIPrinted);
}

export function buildWarrensFleshHigherContent() {
  const fleshI = buildWarrensFleshIContent();
  return warrensFleshHigherContentSchema.parse({
    schema: "ddbg-warrens-flesh-higher-v1",
    combatReady: true,
    runtimeReady: true,
    sources: fleshI.sources,
    cards: (
      [
        {
          level: 2 as const,
          sharedLife: 123 as const,
          speeds: [2, 2, 3, 3] as const,
          dodges: [2, 2, 3, 1] as const,
          attackValues: [
            [10, 11, 17],
            [10, 4, 7],
            [11, 7, 14],
            [10, 8, 12],
          ] as const,
          damageOverTime: 2 as const,
          descriptionCardId: "boss_ability:warrens:p014" as const,
          combatCardId: "boss_ability:warrens:p017" as const,
          dungeonThreat: "Bigger Troubles" as const,
          hamletThreat: "Creeping Sickness II" as const,
        },
        {
          level: 3 as const,
          sharedLife: 155 as const,
          speeds: [2, 2, 3, 3] as const,
          dodges: [3, 3, 4, 2] as const,
          attackValues: [
            [11, 14, 22],
            [11, 5, 10],
            [12, 9, 17],
            [11, 10, 17],
          ] as const,
          damageOverTime: 3 as const,
          descriptionCardId: "boss_ability:warrens:p015" as const,
          combatCardId: "boss_ability:warrens:p018" as const,
          dungeonThreat: "Huge Troubles" as const,
          hamletThreat: "Creeping Sickness III" as const,
        },
      ] as const
    ).map(
      ({
        level,
        sharedLife,
        speeds,
        dodges,
        attackValues,
        damageOverTime,
        descriptionCardId,
        combatCardId,
        dungeonThreat,
        hamletThreat,
      }) => ({
        level,
        sharedLife,
        faces: fleshI.faces.map((face, index) => {
          const [accuracy, amount, criticalAmount] = attackValues[index]!;
          const skill = face.skills[0]!;
          const healing = "rollKind" in skill && skill.rollKind === "heal";
          return {
            ...face,
            rawId: `monster_medium:warrens:p0${23 + level - 1 + index * 3}`,
            level,
            sharedLife,
            speed: speeds[index],
            dodge: dodges[index],
            skills: [
              {
                ...skill,
                accuracy,
                ...(healing
                  ? { heal: amount, critHeal: criticalAmount }
                  : { damage: amount, critDamage: criticalAmount }),
                effects: skill.effects.map((effect) =>
                  effect.kind === "bleed" || effect.kind === "blight"
                    ? { ...effect, amount: damageOverTime, duration: 3 }
                    : effect,
                ),
              },
            ],
          };
        }),
        abilities: {
          descriptionCardId,
          combatCardId,
          threats: {
            dungeon: {
              name: dungeonThreat,
              subtitle: hamletThreat,
              drawUntilLargeMonster: true,
              ...(level === 3 ? { excludeLevelOneLarge: true } : {}),
            },
            hamlet: {
              name: hamletThreat,
              subtitle: dungeonThreat,
              woundsPerUnvisitedBuilding: level,
            },
          },
        },
      }),
    ),
  });
}
