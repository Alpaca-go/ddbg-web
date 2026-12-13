import { z } from "zod";
import printed from "../../../../normalized/extension/warrens/vvulf_higher.json";
import {
  buildVvulfAttacks,
  canVvulfSummonBrigand,
  vvulfFaceSchema,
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

const vvulfIIICardSchema = z.strictObject({
  level: z.literal(3),
  combatReady: z.literal(true),
  runtimeReady: z.literal(true),
  faces: z.tuple([
    vvulfFaceSchema.extend({
      rawId: z.literal("monster_large:warrens:p004"),
      level: z.literal(3),
    }),
  ]),
  abilities: z.strictObject({
    descriptionCardId: z.literal("boss_ability:warrens:p003"),
    combatCardId: z.literal("boss_ability:warrens:p006"),
    actionsPerRound: z.literal(2),
    barrelOBombs: z.strictObject({ removeAndDamage: z.literal(20) }),
    summonCardId: z.literal("monster_medium:p056").refine((id) => canVvulfSummonBrigand(id, 3)),
    threats: z.strictObject({
      dungeon: z.strictObject({
        name: z.literal("Brigand Onslaught"),
        markDuration: z.literal(3),
        debuffDuration: z.literal(2),
      }),
      hamlet: z.strictObject({
        name: z.literal("Stolen Material III"),
        upgradeGoldIncrease: z.literal(10),
      }),
    }),
  }),
});

export const warrensVvulfHigherContentSchema = z.strictObject({
  schema: z.literal("ddbg-warrens-vvulf-higher-v0"),
  combatReady: z.literal(true),
  runtimeReady: z.literal(true),
  sources: warrensVvulfIContentSchema.shape.sources,
  cards: z.tuple([vvulfIICardSchema, vvulfIIICardSchema]),
});

export type WarrensVvulfHigherContent = z.infer<typeof warrensVvulfHigherContentSchema>;

export const {
  cards: [vvulfIIContent, vvulfIIIContent],
} = warrensVvulfHigherContentSchema.parse(printed);
export const VVULF_II_ATTACKS = buildVvulfAttacks(vvulfIIContent.faces[0]);

export const VVULF_III_ATTACKS = buildVvulfAttacks(vvulfIIIContent.faces[0]);
