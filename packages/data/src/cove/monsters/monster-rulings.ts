import { z } from "zod";
import { monsterEffectPlanSchema } from "../../core/monsters/monster-effects";
import type { MonsterEffectPlan } from "../../core/monsters/monster-effects";
import { monsterStanceGroupsSchema } from "../../shared/monster-stance";

const all = ["aggressive", "defensive", "ranged", "support"] as const;

/** R-COVE-232：按 MG_DD_05 印刷核准的防御与选招字段。 */
export const coveMonsterProfileSchema = z.strictObject({
  ruling: z.literal("R-COVE-232"),
  cardId: z.string().min(1),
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
const coveMonsterAttackRuleSchema = coveMonsterAttackSchema.omit({ effectSignatures: true });
export type CoveMonsterAttack = z.infer<typeof coveMonsterAttackSchema>;

function combat(
  cardId: string,
  slot: number,
  name: string,
  target: CoveMonsterAttack["target"],
  numbers: readonly [number, number, number, number],
  range: number,
  targets: number,
  extra?: {
    effects?: MonsterEffectPlan["effects"];
    afterAttackSelfWounds?: number;
    shuffle?: CoveMonsterAttack["shuffle"];
  },
) {
  return coveMonsterAttackRuleSchema.parse({
    ruling: "R-COVE-230",
    cardId,
    slot,
    name,
    target,
    crit: numbers[0],
    criticalDamage: numbers[1],
    acc: numbers[2],
    damage: numbers[3],
    range,
    targets,
    ...extra,
  });
}

function nonCombat(
  cardId: string,
  slot: number,
  name: string,
  target: CoveMonsterAttack["target"],
  extra?: {
    shuffle?: CoveMonsterAttack["shuffle"];
    range?: number;
    targets?: number;
    effects?: MonsterEffectPlan["effects"];
  },
) {
  return coveMonsterAttackRuleSchema.parse({
    ruling: "R-COVE-230",
    cardId,
    slot,
    name,
    target,
    ...extra,
  });
}

const PS = "monster_medium:cove:p001";
const DT = "monster_medium:cove:p004";
const PG = "monster_medium:cove:p007";
const DS = "monster_medium:cove:p010";
const SM = "monster_medium:cove:p013";
const GU = "monster_medium:cove:p016";
const SG = "monster_medium:cove:p020";
const UM = "monster_large:cove:p001";
const UM2 = "monster_large:cove:p002";

export const COVE_MONSTER_ATTACK_RULES = [
  combat(PS, 1, "Stress Wave", "Crowded", [0, 2, 9, 1], 2, 2, {
    effects: [
      { type: "shuffle", scope: "self", direction: "push", distance: 1 },
      { type: "stress", scope: "target", amount: 1 },
    ],
  }),
  nonCombat(PS, 2, "Call of the Deep", "Most Wounded Monster", {
    range: 1,
    targets: 1,
    effects: [
      { type: "heal", scope: "target", amount: 9 },
      { type: "status", scope: "target", kind: "buff", duration: 2 },
    ],
  }),
  combat(PS, 3, "Ceremonial Cut", "Closest", [1, 6, 7, 3], 0, 1),
  combat(DT, 1, "Gargling Grab", "Closest", [0, 10, 7, 7], 0, 1, {
    effects: [{ type: "stress", scope: "target", amount: 1 }],
  }),
  combat(DT, 2, "The Revenge", "Crowded", [1, 14, 20, 9], 1, 4, {
    effects: [
      { type: "shuffle", scope: "self", direction: "pull", distance: 1 },
      { type: "stress", scope: "target", amount: 1 },
    ],
    afterAttackSelfWounds: 10,
  }),
  combat(PG, 1, "Seaward Slash", "Closest", [0, 11, 8, 7], 0, 1),
  combat(PG, 2, "Spearfishing", "Furthest", [1, 8, 8, 5], 2, 1),
  combat(DS, 1, "Shocker", "Furthest", [1, 2, 10, 1], 1, 1, {
    effects: [
      { type: "status", scope: "target", kind: "stun", duration: 1 },
      { type: "status", scope: "target", kind: "debuff", duration: 1 },
      { type: "disease", scope: "target" },
    ],
  }),
  combat(DS, 2, "Salty Gouge", "Closest", [1, 6, 10, 3], 0, 1, {
    effects: [
      { type: "status", scope: "target", kind: "bleed", amount: 2, duration: 2 },
      { type: "status", scope: "target", kind: "debuff", duration: 2 },
      { type: "disease", scope: "target" },
    ],
  }),
  combat(SM, 1, "Brine", "Closest", [0, 5, 7, 3], 1, 1, {
    effects: [
      { type: "status", scope: "target", kind: "debuff", duration: 2 },
      { type: "disease", scope: "target" },
    ],
  }),
  combat(GU, 1, "Octosestus", "Closest", [1, 7, 8, 4], 1, 1, {
    effects: [{ type: "status", scope: "target", kind: "bleed", amount: 2, duration: 2 }],
  }),
  nonCombat(GU, 2, "Barnacle Barrier", "Self", {
    effects: [
      { type: "status", scope: "self", kind: "guard", duration: 1 },
      { type: "status", scope: "self", kind: "buff", duration: 2 },
    ],
  }),
  combat(SG, 1, "Maddening Shanty", "Furthest", [0, 4, 9, 2], 2, 1, {
    effects: [
      { type: "shuffle", scope: "self", direction: "pull", distance: 2 },
      { type: "status", scope: "target", kind: "debuff", duration: 2 },
      { type: "stress", scope: "target", amount: 2 },
    ],
  }),
  combat(SG, 2, "Offkilter Jig", "Crowded", [0, 1, 9, 0], 2, 4, {
    effects: [
      { type: "shuffle", scope: "self", direction: "push", distance: 2 },
      { type: "stress", scope: "target", amount: 1 },
      { type: "negativeQuirk", scope: "target" },
    ],
  }),
  combat(UM, 1, "Arterial Pinch", "Closest", [1, 4, 9, 2], 1, 1, {
    effects: [
      { type: "status", scope: "target", kind: "bleed", amount: 3, duration: 3 },
      { type: "status", scope: "target", kind: "debuff", duration: 2 },
    ],
  }),
  combat(UM, 2, "Tidal Slam", "Closest", [1, 11, 9, 7], 1, 1, {
    shuffle: { scope: "target", direction: "push", distance: 3 },
    effects: [{ type: "status", scope: "target", kind: "stun", duration: 1 }],
  }),
  combat(UM2, 1, "Arterial Pinch", "Closest", [1, 4, 9, 2], 1, 1, {
    effects: [
      { type: "status", scope: "target", kind: "bleed", amount: 3, duration: 3 },
      { type: "status", scope: "target", kind: "debuff", duration: 2 },
    ],
  }),
  combat(UM2, 2, "Tidal Slam", "Closest", [1, 11, 9, 7], 1, 1, {
    shuffle: { scope: "target", direction: "push", distance: 3 },
    effects: [{ type: "status", scope: "target", kind: "stun", duration: 1 }],
  }),
] as const;

export { all as COVE_MONSTER_STANCES };
