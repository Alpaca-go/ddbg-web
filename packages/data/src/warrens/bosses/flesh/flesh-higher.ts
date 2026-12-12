import printed from "../../../../normalized/extension/warrens/flesh_higher.json";
import { z } from "zod";
import { warrensFleshIContentSchema } from "./flesh";

export const warrensFleshHigherContentSchema = z.strictObject({
  schema: z.literal("ddbg-warrens-flesh-higher-v0"),
  combatReady: z.literal(true),
  runtimeReady: z.literal(true),
  sources: warrensFleshIContentSchema.shape.sources,
  cards: z
    .array(
      z.strictObject({
        level: z.union([z.literal(2), z.literal(3)]),
        sharedLife: z.union([z.literal(123), z.literal(155)]),
        faces: warrensFleshIContentSchema.shape.faces,
        abilities: z.strictObject({
          descriptionCardId: z.enum(["boss_ability:warrens:p014", "boss_ability:warrens:p015"]),
          combatCardId: z.enum(["boss_ability:warrens:p017", "boss_ability:warrens:p018"]),
          threats: z.strictObject({
            dungeon: z.strictObject({
              name: z.enum(["Bigger Troubles", "Huge Troubles"]),
              subtitle: z.enum(["Creeping Sickness II", "Creeping Sickness III"]),
              drawUntilLargeMonster: z.literal(true),
              excludeLevelOneLarge: z.literal(true).optional(),
            }),
            hamlet: z.strictObject({
              name: z.enum(["Creeping Sickness II", "Creeping Sickness III"]),
              subtitle: z.enum(["Bigger Troubles", "Huge Troubles"]),
              woundsPerUnvisitedBuilding: z.union([z.literal(2), z.literal(3)]),
            }),
          }),
        }),
      }),
    )
    .length(2)
    .refine(
      ([two, three]) =>
        two?.level === 2 &&
        three?.level === 3 &&
        two.abilities.descriptionCardId === "boss_ability:warrens:p014" &&
        two.abilities.combatCardId === "boss_ability:warrens:p017" &&
        three.abilities.descriptionCardId === "boss_ability:warrens:p015" &&
        three.abilities.combatCardId === "boss_ability:warrens:p018" &&
        two.abilities.threats.dungeon.excludeLevelOneLarge === undefined &&
        three.abilities.threats.dungeon.excludeLevelOneLarge === true &&
        [two, three].every(
          (card) =>
            card.sharedLife === (card.level === 2 ? 123 : 155) &&
            card.abilities.threats.hamlet.woundsPerUnvisitedBuilding === card.level &&
            card.faces.every(
              (face, index) =>
                face.level === card.level &&
                face.sharedLife === card.sharedLife &&
                face.role === ["head", "bone", "heart", "butt"][index] &&
                face.rawId === `monster_medium:warrens:p0${23 + (card.level - 1) + index * 3}`,
            ),
        ),
    ),
});

export type WarrensFleshHigherContent = z.infer<typeof warrensFleshHigherContentSchema>;

const higherCards = warrensFleshHigherContentSchema.parse(printed).cards;
export const fleshIIContent = higherCards[0]!;
export const fleshIIIContent = higherCards[1]!;
