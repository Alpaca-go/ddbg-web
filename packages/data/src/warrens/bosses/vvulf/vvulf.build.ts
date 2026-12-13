import vvulfIPrinted from "../../../../normalized/extension/warrens/vvulf_i.json";
import { warrensVvulfIContentSchema } from "./vvulf";
import { warrensVvulfHigherContentSchema } from "./vvulf-higher";

export function buildWarrensVvulfIContent() {
  return warrensVvulfIContentSchema.parse(vvulfIPrinted);
}

export function buildWarrensVvulfHigherContent() {
  const vvulfI = buildWarrensVvulfIContent();
  return warrensVvulfHigherContentSchema.parse({
    schema: "ddbg-warrens-vvulf-higher-v1",
    combatReady: true,
    runtimeReady: true,
    sources: vvulfI.sources,
    cards: [
      {
        level: 2,
        faces: [
          {
            ...vvulfI.faces[0],
            rawId: "monster_large:warrens:p003",
            level: 2,
            life: 88,
            dodge: 1,
            skills: vvulfI.faces[0].skills.map((s) =>
              s.slot === 2 ? s : { ...s, critDamage: 4, accuracy: 11, damage: 2 },
            ),
          },
        ],
        abilities: {
          descriptionCardId: "boss_ability:warrens:p002",
          combatCardId: "boss_ability:warrens:p005",
          actionsPerRound: 2,
          barrelOBombs: { removeAndDamage: 15 },
          summonCardId: "monster_medium:p024",
          threats: {
            dungeon: { name: "Brigand Assault", markDuration: 2, debuffDuration: 1 },
            hamlet: { name: "Stolen Material II", upgradeGoldIncrease: 7 },
          },
        },
      },
      {
        level: 3,
        faces: [
          {
            ...vvulfI.faces[0],
            rawId: "monster_large:warrens:p004",
            level: 3,
            life: 111,
            dodge: 2,
            skills: vvulfI.faces[0].skills.map((s) =>
              s.slot === 2 ? s : { ...s, critDamage: 6, damage: 3, accuracy: 12 },
            ),
          },
        ],
        abilities: {
          descriptionCardId: "boss_ability:warrens:p003",
          combatCardId: "boss_ability:warrens:p006",
          actionsPerRound: 2,
          barrelOBombs: { removeAndDamage: 20 },
          summonCardId: "monster_medium:p056",
          threats: {
            dungeon: { name: "Brigand Onslaught", markDuration: 3, debuffDuration: 2 },
            hamlet: { name: "Stolen Material III", upgradeGoldIncrease: 10 },
          },
        },
      },
    ],
  });
}
