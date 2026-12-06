import { z } from "zod";
import { monsterEffectPlanSchema } from "../../shared/monsters/monster-effects";
import type { MonsterEffectPlan } from "../../shared/monsters/monster-effects";
import { monsterStanceGroupsSchema } from "../../shared/monster-stance";

/** 已确认的完整战斗属性；原始图标命名状态单独保留。 */
export const wealdMonsterProfileSchema = z.strictObject({
  cardId: z.string().regex(/^monster_(medium|large):weald:p\d{3}$/),
  name: z.string().min(1),
  life: z.int().positive(),
  pages: z.array(z.int().positive()).min(1),
  dodge: z.int().nonnegative(),
  speed: z.int().nonnegative(),
  stanceSlots: z.union([z.literal(1), z.literal(2)]),
  stanceGroups: monsterStanceGroupsSchema,
  resistance: z.enum(["blight", "stun"]),
  resistanceIcon: z.string().regex(/^[a-f0-9]{10}$/),
  immunities: z.array(z.never()).length(0),
});

export const wealdMonsterProfileRuleSchema = wealdMonsterProfileSchema.omit({
  resistanceIcon: true,
});

/** 仅当前五种 I 级怪物；保留原始效果签名，不批准整卡或全局图标。 */
export const wealdMonsterAttackSchema = z.strictObject({
  cardId: z.string().regex(/^monster_(medium|large):weald:p\d{3}$/),
  slot: z.int().min(1).max(3),
  name: z.string().min(1),
  target: z.enum(["Closest", "Furthest", "Crowded", "Marked -> Closest"]),
  crit: z.int().min(0).max(10),
  criticalDamage: z.int().nonnegative(),
  acc: z.int().min(0).max(10),
  damage: z.int().nonnegative(),
  range: z.int().nonnegative(),
  targets: z.int().min(1).max(4),
  effectSignatures: z.array(z.string().min(1)).optional(),
  effects: monsterEffectPlanSchema.shape.effects.optional(),
  summon: z
    .strictObject({
      cardId: z.enum(["monster_medium:weald:p001", "monster_large:weald:p001"]),
      count: z.literal(1),
    })
    .optional(),
});
const wealdMonsterAttackRuleSchema = wealdMonsterAttackSchema.omit({ effectSignatures: true });
export type WealdMonsterAttack = z.infer<typeof wealdMonsterAttackSchema>;
export type WealdMonsterDamageRoll = Pick<
  WealdMonsterAttack,
  "crit" | "criticalDamage" | "acc" | "damage"
>;

const E = "monster_medium:weald:p001";
const G = "monster_medium:weald:p006";
const S = "monster_medium:weald:p009";
const A = "monster_medium:weald:p012";
const L = "monster_large:weald:p001";
function skill(
  cardId: string,
  slot: number,
  name: string,
  damageRoll: WealdMonsterDamageRoll,
  range: number,
  targets: number,
  effects?: MonsterEffectPlan["effects"],
  summon?: "monster_medium:weald:p001" | "monster_large:weald:p001",
) {
  return wealdMonsterAttackRuleSchema.parse({
    cardId,
    slot,
    name,
    target:
      cardId === G || (cardId === S && slot === 3)
        ? "Furthest"
        : (cardId === E && slot === 3) ||
            (cardId === A && slot === 2) ||
            (cardId === L && slot === 2)
          ? "Crowded"
          : cardId === S && slot === 2
            ? "Marked -> Closest"
            : "Closest",
    ...damageRoll,
    range,
    targets,
    ...(effects ? { effects } : {}),
    ...(summon ? { summon: { cardId: summon, count: 1 } } : {}),
  });
}

export const WEALD_MONSTER_ATTACK_RULES = [
  skill(E, 1, "Slime", { crit: 1, criticalDamage: 7, acc: 9, damage: 4 }, 1, 1),
  skill(E, 2, "Cytokinesis", { crit: 1, criticalDamage: 2, acc: 9, damage: 1 }, 1, 1, undefined, E),
  skill(
    E,
    3,
    "Ectoplasmic Profusion",
    { crit: 1, criticalDamage: 2, acc: 9, damage: 1 },
    1,
    4,
    [{ type: "stress", scope: "target", amount: 1 }],
    L,
  ),
  skill(G, 1, "Rabid Rush", { crit: 2, criticalDamage: 4, acc: 9, damage: 2 }, 2, 1, [
    { type: "shuffle", scope: "self", direction: "pull", distance: 2 },
    { type: "status", scope: "target", kind: "bleed", amount: 1, duration: 3 },
    { type: "disease", scope: "target" },
  ]),
  skill(S, 1, "Groping Swipe", { crit: 1, criticalDamage: 7, acc: 8, damage: 4 }, 1, 1),
  skill(S, 2, "Rend the Marked", { crit: 1, criticalDamage: 6, acc: 9, damage: 4 }, 1, 1, [
    { type: "damageBonus", condition: "marked", amount: 3 },
  ]),
  skill(S, 3, "Harmless Swipe", { crit: 0, criticalDamage: 6, acc: 5, damage: 3 }, 2, 1, [
    { type: "shuffle", scope: "self", direction: "pull", distance: 1 },
  ]),
  skill(A, 1, "Mark Prey", { crit: 1, criticalDamage: 2, acc: 10, damage: 1 }, 2, 1, [
    { type: "status", scope: "target", kind: "mark", duration: 2 },
    { type: "status", scope: "target", kind: "debuff", duration: 2 },
  ]),
  skill(A, 2, "Rain of Blight", { crit: 1, criticalDamage: 2, acc: 10, damage: 1 }, 2, 2, [
    { type: "status", scope: "target", kind: "blight", amount: 2, duration: 2 },
    { type: "disease", scope: "target" },
  ]),
  skill(A, 3, "Escape Cloud", { crit: 1, criticalDamage: 2, acc: 10, damage: 1 }, 1, 1, [
    { type: "shuffle", scope: "self", direction: "push", distance: 2 },
    { type: "status", scope: "target", kind: "blight", amount: 1, duration: 3 },
  ]),
  skill(L, 1, "Big Slime", { crit: 1, criticalDamage: 9, acc: 9, damage: 6 }, 1, 1),
  skill(L, 2, "Slime Smack", { crit: 3, criticalDamage: 6, acc: 9, damage: 3 }, 1, 2, [
    { type: "status", scope: "target", kind: "stun", duration: 1 },
  ]),
  skill(L, 3, "Cytokinesis", { crit: 1, criticalDamage: 6, acc: 9, damage: 3 }, 1, 1, undefined, L),
] as const;
