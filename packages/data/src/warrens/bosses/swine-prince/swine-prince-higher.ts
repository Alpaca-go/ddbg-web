import { z } from "zod";
import { warrensSwinePrinceIContentSchema } from "./swine-prince";

export const warrensSwinePrinceHigherContentSchema = z.strictObject({
  schema: z.literal("ddbg-warrens-swine-prince-higher-v0"),
  combatReady: z.literal(false),
  runtimeReady: z.literal(false),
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
              effect: z.literal("survivalistDebuff"),
              amount: z.union([z.literal(1), z.literal(2)]),
            }),
          }),
        }),
        setup: warrensSwinePrinceIContentSchema.shape.setup,
      }),
    )
    .length(2),
});

export type WarrensSwinePrinceHigherContent = z.infer<typeof warrensSwinePrinceHigherContentSchema>;
