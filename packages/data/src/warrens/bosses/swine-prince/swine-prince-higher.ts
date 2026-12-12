import { z } from "zod";
import printed from "../../../../normalized/extension/warrens/swine_prince_higher.json";
import { warrensSwinePrinceIContentSchema } from "./swine-prince";

export const warrensSwinePrinceHigherContentSchema = z.strictObject({
  schema: z.literal("ddbg-warrens-swine-prince-higher-v0"),
  combatReady: z.literal(true),
  runtimeReady: z.literal(true),
  sources: warrensSwinePrinceIContentSchema.shape.sources,
  cards: z
    .array(
      z.strictObject({
        level: z.union([z.literal(2), z.literal(3)]),
        faces: warrensSwinePrinceIContentSchema.shape.faces,
        abilities: z.strictObject({
          descriptionCardId: z.enum(["boss_ability:warrens:p008", "boss_ability:warrens:p009"]),
          combatCardId: z.enum(["boss_ability:warrens:p011", "boss_ability:warrens:p012"]),
          enragedDamage: z.union([z.literal(12), z.literal(18)]),
          threats: z.strictObject({
            dungeon: z.strictObject({
              name: z.enum(["Bestial Bloodlust", "Bestial Frenzy"]),
              effect: z.literal("beastMonsterDamageBonus"),
              amount: z.union([z.literal(4), z.literal(6)]),
            }),
            hamlet: z.strictObject({
              name: z.enum(["Uneasy Times II", "Uneasy Times III"]),
              effect: z.literal("survivalistProvisionDiceReduction"),
              amount: z.union([z.literal(1), z.literal(2)]),
            }),
          }),
        }),
        setup: warrensSwinePrinceIContentSchema.shape.setup,
      }),
    )
    .length(2)
    .superRefine((cards, ctx) => {
      const identities = [
        [
          "monster_large:warrens:p006",
          "monster_medium:warrens:p021",
          "boss_ability:warrens:p008",
          "boss_ability:warrens:p011",
        ],
        [
          "monster_large:warrens:p007",
          "monster_medium:warrens:p022",
          "boss_ability:warrens:p009",
          "boss_ability:warrens:p012",
        ],
      ] as const;
      for (const [index, expected] of identities.entries()) {
        const card = cards[index];
        const level = index + 2;
        if (
          !card ||
          card.level !== level ||
          card.faces.some(
            (face, faceIndex) => face.level !== level || face.rawId !== expected[faceIndex],
          ) ||
          card.abilities.descriptionCardId !== expected[2] ||
          card.abilities.combatCardId !== expected[3]
        )
          ctx.addIssue({
            code: "custom",
            path: [index],
            message: "Swine Prince 高等级卡片与印刷身份不符",
          });
      }
    }),
});

export type WarrensSwinePrinceHigherContent = z.infer<typeof warrensSwinePrinceHigherContentSchema>;
const higherCards = warrensSwinePrinceHigherContentSchema.parse(printed).cards;
export const swinePrinceIIContent = higherCards[0]!;
export const swinePrinceIIIContent = higherCards[1]!;
