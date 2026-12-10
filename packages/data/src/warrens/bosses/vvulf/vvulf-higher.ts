import { z } from "zod";
import printed from "../../../../normalized/extension/warrens/vvulf_higher.json";
import {
  buildVvulfAttacks,
  canVvulfSummonBrigand,
  vvulfFaceSchema,
  warrensVvulfHigherFaceSchema,
  warrensVvulfIContentSchema,
} from "./vvulf";

const vvulfIICardSchema = z.strictObject({
  level: z.literal(2),
  combatReady: z.literal(true),
  runtimeReady: z.literal(true),
  faces: z.tuple([
    vvulfFaceSchema.extend({
      rawId: z.literal("monster_large:warrens:p003"),
      level: z.literal(2),
    }),
  ]),
  abilities: z.strictObject({
    descriptionCardId: z.literal("boss_ability:warrens:p002"),
    combatCardId: z.literal("boss_ability:warrens:p005"),
    actionsPerRound: z.literal(2),
    barrelOBombs: z.strictObject({ removeAndDamage: z.literal(15) }),
    summonCardId: z.literal("monster_medium:p024").refine((id) => canVvulfSummonBrigand(id, 2)),
    threats: z.strictObject({
      dungeon: z.strictObject({
        name: z.literal("Brigand Assault"),
        markDuration: z.literal(2),
        debuffDuration: z.literal(1),
      }),
      hamlet: z.strictObject({
        name: z.literal("Stolen Material II"),
        upgradeGoldIncrease: z.literal(7),
      }),
    }),
  }),
});

export const warrensVvulfHigherContentSchema = z.strictObject({
  schema: z.literal("ddbg-warrens-vvulf-higher-v0"),
  sources: warrensVvulfIContentSchema.shape.sources,
  cards: z.tuple([
    vvulfIICardSchema,
    z.strictObject({
      level: z.literal(3),
      combatReady: z.literal(false),
      runtimeReady: z.literal(false),
      faces: z.tuple([warrensVvulfHigherFaceSchema]),
      abilities: z.strictObject({
        descriptionCardId: z.literal("boss_ability:warrens:p003"),
        combatCardId: z.literal("boss_ability:warrens:p006"),
        barrelOBombs: z.strictObject({
          removeAndDamage: z.literal(20),
        }),
        reinforcements: z.strictObject({
          fusilierCard: z.literal("Brigand Raider"),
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
  ]),
});

export type WarrensVvulfHigherContent = z.infer<typeof warrensVvulfHigherContentSchema>;

export const vvulfIIContent = warrensVvulfHigherContentSchema.parse(printed).cards[0];
export const VVULF_II_ATTACKS = buildVvulfAttacks(vvulfIIContent.faces[0]);
