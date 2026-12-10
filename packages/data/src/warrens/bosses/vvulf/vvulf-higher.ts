import { z } from "zod";
import { warrensVvulfHigherFaceSchema, warrensVvulfIContentSchema } from "./vvulf";

export const warrensVvulfHigherContentSchema = z.strictObject({
  schema: z.literal("ddbg-warrens-vvulf-higher-v0"),
  combatReady: z.literal(false),
  runtimeReady: z.literal(false),
  sources: warrensVvulfIContentSchema.shape.sources,
  cards: z
    .array(
      z.strictObject({
        level: z.union([z.literal(2), z.literal(3)]),
        faces: z.tuple([warrensVvulfHigherFaceSchema]),
        abilities: z.strictObject({
          descriptionCardId: z.enum(["boss_ability:warrens:p002", "boss_ability:warrens:p003"]),
          combatCardId: z.enum(["boss_ability:warrens:p005", "boss_ability:warrens:p006"]),
          barrelOBombs: z.strictObject({
            removeAndDamage: z.union([z.literal(15), z.literal(20)]),
          }),
          reinforcements: z.strictObject({
            fusilierCard: z.enum(["Brigand Cutthroat", "Brigand Raider"]),
            listedInAbility: z.literal(true),
          }),
          threats: z.strictObject({
            dungeon: z.strictObject({
              name: z.string(),
              subtitle: z.string(),
              summary: z.string().optional(),
              recordedOnly: z.literal(true).optional(),
            }),
            hamlet: z.strictObject({
              name: z.string(),
              subtitle: z.string(),
              summary: z.string().optional(),
              recordedOnly: z.literal(true).optional(),
            }),
          }),
        }),
      }),
    )
    .length(2),
});

export type WarrensVvulfHigherContent = z.infer<typeof warrensVvulfHigherContentSchema>;
