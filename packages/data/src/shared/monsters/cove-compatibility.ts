import { z } from "zod";
import { monsterEffectPlanSchema } from "../../shared/monsters/monster-effects";
import { monsterStanceGroupsSchema } from "../monster-stance";

// 旧发布目录与存档共用此结构；逐卡核准表留在 Cove 内容包。
/** R-COVE-232：按 MG_DD_05 印刷核准的防御与选招字段。 */
export const coveMonsterProfileSchema = z.strictObject({
  ruling: z.literal("R-COVE-232"),
  cardId: z.string().regex(/^monster_(medium|large):cove:p\d{3}$/),
  name: z.string().min(1),
  life: z.int().positive(),
  pages: z.array(z.int().positive()).min(1),
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  dodge: z.int().nonnegative(),
  speed: z.int().nonnegative(),
  stanceSlots: z.union([z.literal(1), z.literal(2)]),
  stanceGroups: monsterStanceGroupsSchema,
  resistanceIcons: z.array(z.string().regex(/^[a-f0-9]{10}$/)),
  immunityIcons: z.array(z.string().regex(/^[a-f0-9]{10}$/)),
  resistances: z.array(z.enum(["stun", "bleed", "blight", "debuff"])),
  immunities: z.array(z.enum(["stun", "bleed", "blight", "debuff"])),
  shuffleResist: z.boolean().optional(),
  shuffleImmune: z.boolean().optional(),
  innateProtection: z.boolean().optional(),
});

/** R-COVE-230：技能 Crit / critDamage / Acc / damage 与印刷签名。 */
export const coveMonsterAttackSchema = z.strictObject({
  ruling: z.literal("R-COVE-230"),
  cardId: z.string().regex(/^monster_(medium|large):cove:p\d{3}$/),
  slot: z.int().min(1).max(3),
  name: z.string().min(1),
  target: z.enum([
    "Closest",
    "Furthest",
    "Crowded",
    "Self",
    "Most Wounded Monster",
    "Most Stressed",
  ]),
  crit: z.int().min(0).max(20).optional(),
  criticalDamage: z.int().nonnegative().optional(),
  acc: z.int().min(0).max(20).optional(),
  damage: z.int().nonnegative().optional(),
  range: z.int().nonnegative().optional(),
  targets: z.int().min(1).max(4).optional(),
  effectSignatures: z.array(z.string().min(1)).optional(),
  effects: monsterEffectPlanSchema.shape.effects.optional(),
  afterAttackSelfWounds: z.int().positive().optional(),
  shuffle: z
    .strictObject({
      scope: z.enum(["self", "target"]),
      direction: z.enum(["push", "pull"]),
      distance: z.int().positive(),
    })
    .optional(),
});
export type CoveMonsterAttack = z.infer<typeof coveMonsterAttackSchema>;
