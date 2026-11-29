import { z } from "zod";
import { STATUS_DEFINITIONS, STATUS_KINDS } from "./status-kinds";

/** 可执行效果词条。卡牌只提供本次执行需要的参数。 */
export const EFFECTS = {
  status: STATUS_DEFINITIONS,
  shortenCondition: { turns: 1 },
} as const;

export const statusEffectSchema = z
  .strictObject({
    kind: z.enum(STATUS_KINDS),
    duration: z.int().positive(),
    amount: z.int().nonnegative().optional(),
  })
  .refine(
    ({ kind, amount }) => (EFFECTS.status[kind].turnStart === "wounds") === (amount !== undefined),
    { path: ["amount"], message: "持续伤害需要面值，其他状态不接受面值" },
  );

export const conditionalDamageSchema = z.strictObject({
  amount: z.int().positive(),
  condition: z.enum(["marked", "unholy", "stunned", "human", "blighted", "eldritch"]),
});
export type ConditionalDamage = Readonly<z.infer<typeof conditionalDamageSchema>>;

export const CONDITIONAL_DAMAGE_SUFFIX = {
  marked: "{mark}",
  stunned: "{stun}",
  blighted: "{blight}",
  human: "Humans",
  eldritch: "Eldritch",
  unholy: "Unholy",
} as const satisfies Readonly<Record<ConditionalDamage["condition"], string>>;

const attackShuffleSchema = z.strictObject({
  direction: z.enum(["push", "pull"]),
  distance: z.int().positive(),
});

export const directAttackSchema = z
  .strictObject({
    stances: z.array(z.enum(["support", "ranged", "defensive", "aggressive"])).min(1),
    range: z.int().nonnegative(),
    rangeMinimum: z.int().nonnegative().optional(),
    monsterTargets: z.int().positive(),
    hit: z.strictObject({ threshold: z.int().nonnegative(), damage: z.int().nonnegative() }),
    critical: z.strictObject({ threshold: z.int().nonnegative(), damage: z.int().nonnegative() }),
    onHit: z.array(statusEffectSchema),
    onUse: z.array(statusEffectSchema).optional(),
    targetLight: z.int().min(-5).max(5).optional(),
    selfHeal: z.int().positive().optional(),
    combinedHealMarker: z.literal(true).optional(),
    selfWound: z.int().positive().optional(),
    selfStress: z.int().optional(),
    requiredForm: z.enum(["human", "beast"]).optional(),
    damageBonus: conditionalDamageSchema.optional(),
    damageBonuses: z.array(conditionalDamageSchema).min(2).optional(),
    damageWithOwnBleedOrBlight: z.int().positive().optional(),
    ignoresProtection: z.literal(true).optional(),
    ignoresGuard: z.literal(true).optional(),
    selfShuffle: attackShuffleSchema.optional(),
    targetShuffle: attackShuffleSchema.optional(),
  })
  .refine(({ range, rangeMinimum }) => rangeMinimum === undefined || rangeMinimum <= range, {
    path: ["rangeMinimum"],
    message: "最小射程不能超过最大射程",
  })
  .refine(({ damageBonus, damageBonuses }) => !damageBonus || !damageBonuses, {
    path: ["damageBonuses"],
    message: "单条和多条条件伤害不能同时登记",
  });

export type DirectAttack = Readonly<z.infer<typeof directAttackSchema>>;

export const healSupportSchema = z
  .strictObject({
    stances: z.array(z.enum(["support", "ranged", "defensive", "aggressive"])).min(1),
    range: z.int().nonnegative().optional(),
    rangeMinimum: z.int().nonnegative().optional(),
    selfRange: z.literal(true).optional(),
    requiredForm: z.enum(["human", "beast"]).optional(),
    heroTargets: z.int().nonnegative(),
    effect: z.literal("heal").optional(),
    hit: z
      .strictObject({
        threshold: z.int().nonnegative(),
        heal: z.int().nonnegative().optional(),
      })
      .optional(),
    critical: z
      .strictObject({
        threshold: z.int().nonnegative(),
        heal: z.int().nonnegative().optional(),
      })
      .optional(),
    selfHeal: z.int().nonnegative().optional(),
    selfStress: z.int().optional(),
    selfHealStress: z.strictObject({ heal: z.int().nonnegative(), stress: z.int() }).optional(),
    combinedHealMarker: z.literal(true).optional(),
    targetHeal: z.int().nonnegative().optional(),
    targetStress: z.int().optional(),
    targetLight: z.int().min(-5).max(5).optional(),
    onHit: z.array(statusEffectSchema).optional(),
    onUse: z.array(statusEffectSchema).optional(),
    removal: z
      .array(
        z.strictObject({
          scope: z.enum(["self", "target"]),
          kinds: z
            .array(z.enum(["bleed", "blight"]))
            .length(2)
            .refine((kinds) => new Set(kinds).size === kinds.length, "移除状态种类不得重复"),
        }),
      )
      .min(1)
      .optional(),
  })
  .refine(
    ({ range, rangeMinimum, selfRange }) => {
      if (selfRange) return range === undefined && rangeMinimum === undefined;
      if (range === undefined) return false;
      return rangeMinimum === undefined || rangeMinimum <= range;
    },
    { path: ["rangeMinimum"], message: "自身射程不能再登记距离，最小射程不能超过最大射程" },
  )
  .refine(({ hit, critical }) => !critical || hit !== undefined, {
    path: ["critical"],
    message: "有暴击判定时必须同时登记命中判定",
  })
  .refine(
    ({ selfHeal, selfStress, selfHealStress }) =>
      !selfHealStress || (selfHeal === undefined && selfStress === undefined),
    { path: ["selfHealStress"], message: "成对自身治疗减压不能与单独自身治疗或压力同时登记" },
  );

export type HealSupport = Readonly<z.infer<typeof healSupportSchema>>;

export const buffGuardSchema = z
  .strictObject({
    stances: z.array(z.enum(["support", "ranged", "defensive", "aggressive"])).min(1),
    range: z.int().nonnegative().optional(),
    rangeMinimum: z.int().nonnegative().optional(),
    selfRange: z.literal(true).optional(),
    heroTargets: z.int().nonnegative(),
    hit: z.strictObject({ threshold: z.int().nonnegative() }).optional(),
    critical: z.strictObject({ threshold: z.int().nonnegative() }).optional(),
    selfLight: z.int().min(-5).max(5).optional(),
    targetLight: z.int().min(-5).max(5).optional(),
    onHit: z.array(statusEffectSchema).optional(),
    onUse: z.array(statusEffectSchema).optional(),
    removal: z
      .array(
        z.strictObject({
          scope: z.enum(["self", "target"]),
          kinds: z
            .array(z.enum(["bleed", "blight"]))
            .length(2)
            .refine((kinds) => new Set(kinds).size === kinds.length, "移除状态种类不得重复"),
        }),
      )
      .min(1)
      .optional(),
    selfShuffle: attackShuffleSchema.optional(),
    targetShuffle: attackShuffleSchema.optional(),
    selfShufflePushOptions: z
      .tuple([z.int().positive(), z.int().positive()])
      .refine(([left, right]) => left !== right, {
        message: "自身可选 Push 的两个距离必须不同",
      })
      .optional(),
  })
  .refine(
    ({ range, rangeMinimum, selfRange }) => {
      if (selfRange) return range === undefined && rangeMinimum === undefined;
      if (range === undefined) return false;
      return rangeMinimum === undefined || rangeMinimum <= range;
    },
    { path: ["rangeMinimum"], message: "自身射程不能再登记距离，最小射程不能超过最大射程" },
  )
  .refine(({ hit, critical }) => !critical || hit !== undefined, {
    path: ["critical"],
    message: "有暴击判定时必须同时登记命中判定",
  })
  .refine(({ selfShuffle, selfShufflePushOptions }) => !selfShuffle || !selfShufflePushOptions, {
    path: ["selfShufflePushOptions"],
    message: "固定自身位移与可选 Push 不能同时登记",
  });

export type BuffGuard = Readonly<z.infer<typeof buffGuardSchema>>;

export const controlSchema = z
  .strictObject({
    stances: buffGuardSchema.shape.stances,
    range: z.int().nonnegative(),
    rangeMinimum: buffGuardSchema.shape.rangeMinimum,
    monsterTargets: z.int().positive(),
    hit: z.strictObject({ threshold: z.int().nonnegative() }),
    critical: buffGuardSchema.shape.critical,
    onHit: z.array(statusEffectSchema).min(1),
    onUse: buffGuardSchema.shape.onUse,
    selfShuffle: attackShuffleSchema.optional(),
    targetShuffleChoice: z
      .strictObject({ distance: z.int().positive(), requiredForStatus: z.literal(true).optional() })
      .optional(),
  })
  .refine(({ range, rangeMinimum }) => rangeMinimum === undefined || rangeMinimum <= range, {
    path: ["rangeMinimum"],
    message: "最小射程不能超过最大射程",
  });

export type ControlSkill = Readonly<z.infer<typeof controlSchema>>;

const specialTransformFaceSchema = z.strictObject({
  onUseDuration: z.int().positive(),
});

export const specialSkillSchema = z.discriminatedUnion("kind", [
  z
    .strictObject({
      kind: z.literal("flare"),
      stances: buffGuardSchema.shape.stances,
      range: z.int().nonnegative(),
      rangeMinimum: z.int().nonnegative(),
      mixedTargets: z.int().positive(),
      hit: controlSchema.shape.hit,
      monsterDebuffDuration: z.int().positive(),
    })
    .refine(({ range, rangeMinimum }) => rangeMinimum <= range, { path: ["rangeMinimum"] }),
  z.strictObject({
    kind: z.literal("transfer"),
    stances: buffGuardSchema.shape.stances,
    range: z.int().nonnegative(),
    onUse: z
      .tuple([
        z.strictObject({ kind: z.enum(["mark", "buff"]), duration: z.int().positive() }),
        z.strictObject({ kind: z.enum(["mark", "buff"]), duration: z.int().positive() }),
      ])
      .refine(([left, right]) => left.kind !== right.kind, "转移技能必须同时声明标记与增益"),
  }),
  z.strictObject({
    kind: z.literal("transform"),
    stances: buffGuardSchema.shape.stances,
    front: specialTransformFaceSchema.extend({
      selfHeal: z.int().positive(),
      selfStress: z.int().positive().optional(),
      alliesStress: z.int().positive(),
    }),
    back: specialTransformFaceSchema.extend({
      selfStress: z.int().negative(),
      alliesStress: z.int().negative(),
    }),
  }),
]);

export type SpecialSkill = Readonly<z.infer<typeof specialSkillSchema>>;
