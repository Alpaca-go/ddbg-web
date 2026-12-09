import { z } from "zod";
import { warrensFleshIContentSchema } from "./flesh";

export const warrensFleshHigherContentSchema = z.strictObject({
  schema: z.literal("ddbg-warrens-flesh-higher-v0"),
  combatReady: z.literal(false),
  runtimeReady: z.literal(false),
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
              implementDraw: z.literal(false),
            }),
            hamlet: z.strictObject({
              name: z.enum(["Creeping Sickness II", "Creeping Sickness III"]),
              subtitle: z.enum(["Bigger Troubles", "Huge Troubles"]),
              summary: z.string(),
            }),
          }),
        }),
      }),
    )
    .length(2),
});

export type WarrensFleshHigherContent = z.infer<typeof warrensFleshHigherContentSchema>;
