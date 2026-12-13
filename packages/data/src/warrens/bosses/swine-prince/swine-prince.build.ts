import swinePrinceIPrinted from "../../../../normalized/extension/warrens/swine_prince_i.json";
import { warrensSwinePrinceIContentSchema } from "./swine-prince";
import { warrensSwinePrinceHigherContentSchema } from "./swine-prince-higher";

export function buildWarrensSwinePrinceIContent() {
  return warrensSwinePrinceIContentSchema.parse(swinePrinceIPrinted);
}

export function buildWarrensSwinePrinceHigherContent() {
  const swinePrinceI = buildWarrensSwinePrinceIContent();
  return warrensSwinePrinceHigherContentSchema.parse({
    schema: "ddbg-warrens-swine-prince-higher-v1",
    combatReady: true,
    runtimeReady: true,
    sources: swinePrinceI.sources,
    cards: (
      [
        {
          level: 2 as const,
          princeId: "monster_large:warrens:p006" as const,
          wilburId: "monster_medium:warrens:p021" as const,
          princeLife: 121 as const,
          wilburLife: 18 as const,
          princeAttacks: [
            [11, 9, 14],
            [11, 7, 12],
            [9, 9, 14],
          ] as const,
          wilburAttack: [12, 2, 4] as const,
          abilities: {
            descriptionCardId: "boss_ability:warrens:p008" as const,
            combatCardId: "boss_ability:warrens:p011" as const,
            enragedDamage: 12 as const,
            threats: {
              dungeon: {
                name: "Bestial Bloodlust" as const,
                effect: "beastMonsterDamageBonus" as const,
                amount: 4 as const,
              },
              hamlet: {
                name: "Uneasy Times II" as const,
                effect: "survivalistProvisionDiceReduction" as const,
                amount: 1 as const,
              },
            },
          },
        },
        {
          level: 3 as const,
          princeId: "monster_large:warrens:p007" as const,
          wilburId: "monster_medium:warrens:p022" as const,
          princeLife: 171 as const,
          wilburLife: 23 as const,
          princeAttacks: [
            [12, 12, 20],
            [12, 9, 15],
            [10, 12, 20],
          ] as const,
          wilburAttack: [12, 3, 6] as const,
          abilities: {
            descriptionCardId: "boss_ability:warrens:p009" as const,
            combatCardId: "boss_ability:warrens:p012" as const,
            enragedDamage: 18 as const,
            threats: {
              dungeon: {
                name: "Bestial Frenzy" as const,
                effect: "beastMonsterDamageBonus" as const,
                amount: 6 as const,
              },
              hamlet: {
                name: "Uneasy Times III" as const,
                effect: "survivalistProvisionDiceReduction" as const,
                amount: 2 as const,
              },
            },
          },
        },
      ] as const
    ).map(
      ({
        level,
        princeId,
        wilburId,
        princeLife,
        wilburLife,
        princeAttacks,
        wilburAttack,
        abilities,
      }) => ({
        level,
        faces: [
          {
            ...swinePrinceI.faces[0],
            rawId: princeId,
            level,
            life: princeLife,
            dodge: level - 1,
            skills: swinePrinceI.faces[0].skills.map((skill, index) => {
              const [accuracy, damage, critDamage] = princeAttacks[index]!;
              return {
                ...skill,
                accuracy,
                damage,
                critDamage,
                effects: skill.effects.map((effect) =>
                  effect.kind === "damageBonusVsMarked" ? { ...effect, amount: damage } : effect,
                ),
              };
            }),
          },
          {
            ...swinePrinceI.faces[1],
            rawId: wilburId,
            level,
            life: wilburLife,
            dodge: level + 1,
            skills: swinePrinceI.faces[1].skills.map((skill) => {
              const [accuracy, damage, critDamage] = wilburAttack;
              return { ...skill, accuracy, damage, critDamage };
            }),
          },
        ],
        abilities,
        setup: swinePrinceI.setup,
      }),
    ),
  });
}
