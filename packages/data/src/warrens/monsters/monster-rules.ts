import { z } from "zod";
import { monsterEffectPlanSchema } from "../../shared/monsters/monster-effects";
import type { MonsterEffectPlan } from "../../shared/monsters/monster-effects";
import { monsterStanceGroupsSchema } from "../../shared/monster-stance";
import { STATUS_KINDS } from "../../shared/status-kinds";

const warrensStatusKindSchema = z.enum(STATUS_KINDS);

/** Kyries 2026-12 Warrens 怪物+Boss 技能逐卡核对稿核准的攻击字段。 */
export const warrensMonsterProfileSchema = z.strictObject({
  cardId: z.string().regex(/^monster_(medium|large):warrens:p\d{3}$/),
  name: z.string().min(1),
  life: z.int().positive(),
  pages: z.array(z.int().positive()).min(1),
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  dodge: z.int().nonnegative(),
  speed: z.int().nonnegative(),
  stanceSlots: z.union([z.literal(1), z.literal(2)]),
  stanceGroups: monsterStanceGroupsSchema,
  /** Kyries 裁定抗性 / 免疫（语义种类）；位移用 shuffleResist / shuffleImmune。 */
  resistances: z.array(warrensStatusKindSchema).default([]),
  immunities: z.array(warrensStatusKindSchema).default([]),
  shuffleResist: z.boolean().default(false),
  shuffleImmune: z.boolean().default(false),
});

export const warrensMonsterProfileRuleSchema = warrensMonsterProfileSchema;

export const warrensMonsterAttackSchema = z.strictObject({
  cardId: z.string().regex(/^monster_(medium|large):warrens:p\d{3}$/),
  slot: z.int().min(1).max(3),
  name: z.string().min(1),
  target: z.enum([
    "Closest",
    "Furthest",
    "Crowded",
    "Marked -> Closest",
    "Most Wounded",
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
});

export type WarrensMonsterAttack = z.infer<typeof warrensMonsterAttackSchema>;

const attackRuleSchema = warrensMonsterAttackSchema.omit({ effectSignatures: true });

type DamageRoll = Pick<WarrensMonsterAttack, "crit" | "criticalDamage" | "acc" | "damage">;

function attack(
  cardId: string,
  slot: number,
  name: string,
  target: WarrensMonsterAttack["target"],
  numbers: DamageRoll,
  range: number,
  targets: number,
  effects?: MonsterEffectPlan["effects"],
) {
  return attackRuleSchema.parse({
    cardId,
    slot,
    name,
    target,
    ...numbers,
    range,
    targets,
    ...(effects ? { effects } : {}),
  });
}

const CHOPPER = "monster_medium:warrens:p001";
const SLASHER = "monster_medium:warrens:p004";
const WRETCH = "monster_medium:warrens:p007";
const DRUMMER = "monster_medium:warrens:p010";
const CARRION = "monster_medium:warrens:p013";
const SKIVER = "monster_medium:warrens:p018";
const SWINETAUR = "monster_large:warrens:p001";
const LARGE_CARRION = "monster_large:warrens:p008";

export const WARRENS_MONSTER_ATTACK_RULES: WarrensMonsterAttack[] = [
  attack(
    CHOPPER,
    1,
    "Butcher Cut",
    "Closest",
    { crit: 1, criticalDamage: 8, acc: 9, damage: 5 },
    1,
    1,
    [{ type: "status", scope: "target", kind: "bleed", amount: 2, duration: 2 }],
  ),
  attack(
    CHOPPER,
    2,
    "Ball and Chain",
    "Furthest",
    { crit: 1, criticalDamage: 5, acc: 9, damage: 3 },
    2,
    1,
    [
      { type: "status", scope: "target", kind: "stun", duration: 1 },
      { type: "shuffle", scope: "target", direction: "push", distance: 1 },
    ],
  ),
  attack(
    SLASHER,
    1,
    "Hook Where It Hurts",
    "Closest",
    { crit: 2, criticalDamage: 8, acc: 9, damage: 5 },
    0,
    1,
    [{ type: "shuffle", scope: "self", direction: "push", distance: 1 }],
  ),
  attack(WRETCH, 1, "Vomit", "Furthest", { crit: 2, criticalDamage: 2, acc: 9, damage: 1 }, 2, 1, [
    { type: "stress", scope: "target", amount: 1 },
    { type: "disease", scope: "target" },
  ]),
  attack(
    DRUMMER,
    1,
    "Drum of Doom",
    "Crowded",
    { crit: 1, criticalDamage: 2, acc: 9, damage: 1 },
    1,
    4,
    [{ type: "stress", scope: "target", amount: 1 }],
  ),
  attack(
    DRUMMER,
    2,
    "Drum of Debilitation",
    "Furthest",
    { crit: 1, criticalDamage: 2, acc: 9, damage: 1 },
    2,
    1,
    [
      { type: "status", scope: "target", kind: "debuff", duration: 2 },
      { type: "status", scope: "target", kind: "mark", duration: 2 },
    ],
  ),
  attack(CARRION, 1, "Munch", "Closest", { crit: 2, criticalDamage: 6, acc: 8, damage: 3 }, 1, 1, [
    { type: "damageBonus", condition: "marked", amount: 3 },
    { type: "status", scope: "target", kind: "blight", amount: 1, duration: 3 },
  ]),
  attack(
    SKIVER,
    1,
    "Spit to Roast",
    "Closest",
    { crit: 2, criticalDamage: 19, acc: 11, damage: 14 },
    2,
    1,
    [
      { type: "shuffle", scope: "self", direction: "pull", distance: 1 },
      { type: "status", scope: "target", kind: "stun", duration: 1 },
      { type: "shuffle", scope: "target", direction: "push", distance: 2 },
    ],
  ),
  attack(
    SKIVER,
    2,
    "Cripple Them",
    "Crowded",
    { crit: 1, criticalDamage: 14, acc: 10, damage: 9 },
    2,
    3,
    [
      { type: "status", scope: "target", kind: "blight", amount: 2, duration: 3 },
      { type: "status", scope: "target", kind: "debuff", duration: 1 },
    ],
  ),
  attack(
    SKIVER,
    3,
    "Goring Flight",
    "Closest",
    { crit: 1, criticalDamage: 8, acc: 10, damage: 5 },
    0,
    1,
    [{ type: "shuffle", scope: "self", direction: "push", distance: 3 }],
  ),
  attack(
    SWINETAUR,
    1,
    "Pig Spear",
    "Crowded",
    { crit: 1, criticalDamage: 11, acc: 9, damage: 6 },
    1,
    4,
    [{ type: "shuffle", scope: "self", direction: "pull", distance: 1 }],
  ),
  attack(
    SWINETAUR,
    2,
    "Boar Rush",
    "Furthest",
    { crit: 2, criticalDamage: 17, acc: 9, damage: 11 },
    2,
    1,
    [
      { type: "shuffle", scope: "self", direction: "pull", distance: 2 },
      { type: "status", scope: "target", kind: "stun", duration: 1 },
    ],
  ),
  attack(
    SWINETAUR,
    3,
    "Trot Retreat",
    "Closest",
    { crit: 1, criticalDamage: 10, acc: 8, damage: 7 },
    1,
    1,
    [
      { type: "shuffle", scope: "self", direction: "push", distance: 2 },
      { type: "status", scope: "target", kind: "stun", duration: 1 },
    ],
  ),
  attack(
    LARGE_CARRION,
    1,
    "Weaken Prey",
    "Closest",
    { crit: 1, criticalDamage: 6, acc: 10, damage: 4 },
    1,
    1,
    [
      { type: "status", scope: "target", kind: "debuff", duration: 2 },
      { type: "status", scope: "target", kind: "mark", duration: 2 },
    ],
  ),
  attack(
    LARGE_CARRION,
    2,
    "Tentacle Devour",
    "Closest",
    { crit: 2, criticalDamage: 16, acc: 10, damage: 10 },
    1,
    1,
    [
      { type: "damageBonus", condition: "marked", amount: 5 },
      { type: "status", scope: "target", kind: "debuff", duration: 1 },
    ],
  ),
];
