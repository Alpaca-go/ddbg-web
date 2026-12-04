import { z } from "zod";

const PRINT = "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_05_EN_COVE/";

const sirenSkillSchema = z.strictObject({
  slot: z.int().min(1).max(3),
  name: z.string().min(1),
  target: z.enum(["crowded", "mostStressed", "closest", "furthest", "mostWoundedMonster", "self"]),
  range: z.int().nonnegative(),
  maxTargets: z.int().min(1).max(4),
  crit: z.int().nonnegative(),
  critDamage: z.int().nonnegative(),
  accuracy: z.int().nonnegative(),
  damage: z.int().nonnegative(),
  effects: z.array(
    z.discriminatedUnion("kind", [
      z.strictObject({ kind: z.enum(["selfPush", "selfPull"]), distance: z.int().positive() }),
      z.strictObject({
        kind: z.literal("bleed"),
        amount: z.int().positive(),
        duration: z.int().positive(),
      }),
      z.strictObject({
        kind: z.literal("blight"),
        amount: z.int().positive(),
        duration: z.int().positive(),
      }),
      z.strictObject({ kind: z.literal("stress"), amount: z.int().positive() }),
      z.strictObject({
        kind: z.literal("heal"),
        amount: z.int().positive(),
        scope: z.enum(["self", "target"]),
      }),
      z.strictObject({ kind: z.literal("summon") }),
      z.strictObject({
        kind: z.enum(["stun", "debuff"]),
        duration: z.int().positive(),
      }),
      z.strictObject({ kind: z.literal("disease") }),
      z.strictObject({
        kind: z.literal("light"),
        delta: z.int().refine((n) => n !== 0),
      }),
      z.strictObject({
        kind: z.literal("buff"),
        duration: z.int().positive(),
        scope: z.literal("self"),
      }),
    ]),
  ),
});

const sirenSummonFaceSchema = z.strictObject({
  role: z.enum(["devourSummon", "pressureCrashSummon"]),
  rawId: z.string().regex(/^monster_medium:cove:p\d{3}$/),
  face: z.literal("front"),
  name: z.string().min(1),
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  types: z.array(z.enum(["eldritch", "unholy", "beast"])).min(1),
  stanceSlots: z.literal(1),
  life: z.int().positive(),
  speed: z.int().nonnegative(),
  /** FRONT 无独立 dodge 数字则不填（t70u） */
  dodge: z.int().nonnegative().optional(),
  resistances: z.array(z.enum(["bleed", "blight", "debuff", "stun", "shuffle"])),
  immunities: z.array(z.enum(["stun", "shuffle", "bleed", "blight"])),
  selection: z.array(
    z.strictObject({
      min: z.int().min(1).max(10),
      max: z.int().min(1).max(10),
      slot: z.int().min(1).max(3),
    }),
  ),
  skills: z.array(sirenSkillSchema),
});

const sirenBossFaceSchema = z.strictObject({
  role: z.literal("siren"),
  rawId: z.enum(["monster_large:cove:p006", "monster_large:cove:p007", "monster_large:cove:p008"]),
  face: z.literal("front"),
  name: z.literal("Siren"),
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  types: z.tuple([z.literal("eldritch"), z.literal("large")]),
  stanceSlots: z.literal(2),
  life: z.int().positive(),
  speed: z.int().nonnegative(),
  dodge: z.int().nonnegative().optional(),
  resistances: z.array(z.enum(["bleed", "blight", "debuff", "stun", "shuffle"])),
  immunities: z.array(z.enum(["stun", "shuffle"])),
  selection: z.array(
    z.strictObject({
      min: z.int().min(1).max(10),
      max: z.int().min(1).max(10),
      slot: z.union([z.literal(1), z.literal(2)]),
    }),
  ),
  skills: z.array(sirenSkillSchema),
});

const sirenThreatSchema = z.strictObject({
  dungeon: z.strictObject({
    name: z.string().min(1),
    mode: z.enum(["scoutTorchDrop", "explorationBlankReroll"]),
    torchDrop: z.int().positive().optional(),
  }),
  hamlet: z.strictObject({
    name: z.string().min(1),
    mode: z.literal("luringTunes"),
    prepDaysAffected: z.int().positive(),
    randomHeroOnly: z.boolean(),
  }),
});

const sirenAbilitiesSchema = z.strictObject({
  descriptionCardId: z.string().regex(/^boss_ability:cove:p\d{3}$/),
  combatCardId: z.string().regex(/^boss_ability:cove:p\d{3}$/),
  actionsPerRound: z.literal(2),
  devourSkillSlot: z.literal(2),
  pressureCrashSkillSlot: z.literal(1),
  devourSummonCardId: z.string().regex(/^monster_medium:cove:p\d{3}$/),
  pressureCrashSummonCardId: z.string().regex(/^monster_medium:cove:p\d{3}$/),
  threats: sirenThreatSchema,
});

export const coveSirenContentSchema = z
  .strictObject({
    schema: z.literal("ddbg-cove-siren-i-v1"),
    combatReady: z.literal(true),
    sources: z.strictObject({
      combatLargeFront: z.literal(`${PRINT}DD_EN_COVE_CARDS_140x140_monster_large_FRONT.pdf`),
      combatMediumFront: z.literal(`${PRINT}DD_EN_COVE_CARDS_70_120_monsters_medium_FRONT.pdf`),
      abilityFront: z.literal(`${PRINT}DD_EN_COVE_CARDS_70_120_Boss_Abilities_FRONT.pdf`),
      abilityBack: z.literal(`${PRINT}DD_EN_COVE_CARDS_70_120_Boss_Abilities_BACK.pdf`),
    }),
    roomId: z.literal("room:cove:10"),
    faces: z.tuple([sirenBossFaceSchema, sirenSummonFaceSchema, sirenSummonFaceSchema]),
    abilities: sirenAbilitiesSchema,
    pendingRuleDetails: z.array(z.string()),
    setup: z.strictObject({
      monsterInitiativeCards: z.literal(2),
      heroInitiativeCards: z.literal(4),
    }),
  })
  .superRefine(({ faces: [boss] }, ctx) => {
    if (
      boss.level !== 1 ||
      boss.rawId !== "monster_large:cove:p006" ||
      boss.life !== 62 ||
      boss.dodge !== 1 ||
      boss.speed !== 2
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Siren I 大型战斗卡生命或身份不符（印刷 FRONT p6）",
      });
    }
  });

export const coveSirenHigherContentSchema = z
  .strictObject({
    schema: z.literal("ddbg-cove-siren-higher-v1"),
    combatReady: z.literal(true),
    sources: coveSirenContentSchema.shape.sources,
    roomId: z.literal("room:cove:10"),
    cards: z
      .array(
        z.strictObject({
          level: z.union([z.literal(2), z.literal(3)]),
          faces: z.tuple([sirenBossFaceSchema, sirenSummonFaceSchema, sirenSummonFaceSchema]),
          abilities: sirenAbilitiesSchema,
        }),
      )
      .length(2),
    pendingRuleDetails: z.array(z.string()),
    setup: coveSirenContentSchema.shape.setup,
  })
  .superRefine(({ cards }, ctx) => {
    if (cards.map((c) => c.level).join() !== "2,3") {
      ctx.addIssue({ code: "custom", message: "Siren II/III 等级顺序不符" });
    }
    const ii = cards[0];
    const iii = cards[1];
    if (
      ii?.faces[0].life !== 118 ||
      ii.faces[0].speed !== 2 ||
      ii.faces[0].dodge !== 2 ||
      iii?.faces[0].life !== 158 ||
      iii.faces[0].speed !== 2 ||
      iii.faces[0].dodge !== 3
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Siren II/III Life、Dodge 或 Speed 不符（印刷 FRONT p7/p8）",
      });
    }
  });

export type CoveSirenContent = z.infer<typeof coveSirenContentSchema>;
export type CoveSirenHigherContent = z.infer<typeof coveSirenHigherContentSchema>;
