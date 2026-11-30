import { z } from "zod";

const PRINT = "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_05_EN_COVE/";

const drownedSkillSchema = z.strictObject({
  slot: z.int().min(1).max(3),
  name: z.string().min(1),
  target: z.enum(["furthest", "closest", "crowded"]),
  range: z.int().nonnegative(),
  maxTargets: z.int().min(1).max(4),
  crit: z.int().nonnegative(),
  critDamage: z.int().nonnegative(),
  accuracy: z.int().nonnegative(),
  damage: z.int().nonnegative(),
  effects: z.array(
    z.discriminatedUnion("kind", [
      z.strictObject({
        kind: z.literal("debuff"),
        duration: z.int().positive(),
      }),
      z.strictObject({ kind: z.literal("stress"), amount: z.int().positive() }),
      z.strictObject({
        kind: z.literal("bleed"),
        amount: z.int().positive(),
        duration: z.int().positive(),
      }),
      z.strictObject({
        kind: z.literal("stun"),
        duration: z.int().positive(),
      }),
      z.strictObject({
        kind: z.literal("heal"),
        amount: z.int().positive(),
        scope: z.literal("self"),
      }),
      z.strictObject({ kind: z.literal("targetPull"), distance: z.int().positive() }),
    ]),
  ),
});

const drownedBossFaceSchema = z.strictObject({
  role: z.literal("drownedCrew"),
  rawId: z.enum(["monster_large:cove:p009", "monster_large:cove:p010", "monster_large:cove:p011"]),
  face: z.literal("front"),
  name: z.literal("Drowned Crew"),
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  types: z.tuple([z.literal("unholy"), z.literal("large")]),
  stanceSlots: z.literal(2),
  life: z.int().positive(),
  speed: z.int().nonnegative(),
  dodge: z.int().nonnegative().optional(),
  resistances: z.tuple([z.literal("stun"), z.literal("bleed")]),
  immunities: z.tuple([z.literal("shuffle")]),
  selection: z.array(
    z.strictObject({
      min: z.int().min(1).max(10),
      max: z.int().min(1).max(10),
      slot: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    }),
  ),
  skills: z.array(drownedSkillSchema),
});

const drownedAnchormanFaceSchema = z.strictObject({
  role: z.literal("anchorman"),
  rawId: z.enum([
    "monster_medium:cove:p029",
    "monster_medium:cove:p030",
    "monster_medium:cove:p031",
  ]),
  face: z.literal("front"),
  name: z.literal("Drowned Anchorman"),
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  types: z.tuple([z.literal("unholy"), z.literal("small")]),
  stanceSlots: z.literal(1),
  life: z.int().positive(),
  speed: z.int().nonnegative(),
  dodge: z.int().nonnegative().optional(),
  resistances: z.tuple([z.literal("bleed")]),
  immunities: z.tuple([z.literal("shuffle")]),
  selection: z.array(
    z.strictObject({
      min: z.int().min(1).max(10),
      max: z.int().min(1).max(10),
      slot: z.literal(1),
    }),
  ),
  skills: z.array(drownedSkillSchema),
});

const drownedThreatSchema = z.strictObject({
  dungeon: z.strictObject({
    name: z.string().min(1),
    mode: z.enum(["merryShanties", "hauntedShanties", "eldritchShanties"]),
    buffTurns: z.int().positive().optional(),
  }),
  hamlet: z.strictObject({
    name: z.string().min(1),
    mode: z.literal("repayServices"),
    goldDelta: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  }),
});

const drownedAbilitiesSchema = z.strictObject({
  descriptionCardId: z.string().regex(/^boss_ability:cove:p\d{3}$/),
  combatCardId: z.string().regex(/^boss_ability:cove:p0(16|17|18)$/),
  actionsPerRound: z.literal(2),
  anchormanSummonCardId: z.string().regex(/^monster_medium:cove:p0(29|30|31)$/),
  threats: drownedThreatSchema,
});

export const coveDrownedCrewContentSchema = z
  .strictObject({
    schema: z.literal("ddbg-cove-drowned-crew-i-v1"),
    combatReady: z.literal(true),
    sources: z.strictObject({
      combatLargeFront: z.literal(`${PRINT}DD_EN_COVE_CARDS_140x140_monster_large_FRONT.pdf`),
      combatMediumFront: z.literal(`${PRINT}DD_EN_COVE_CARDS_70_120_monsters_medium_FRONT.pdf`),
      abilityFront: z.literal(`${PRINT}DD_EN_COVE_CARDS_70_120_Boss_Abilities_FRONT.pdf`),
      abilityBack: z.literal(`${PRINT}DD_EN_COVE_CARDS_70_120_Boss_Abilities_BACK.pdf`),
    }),
    roomId: z.literal("room:cove:12"),
    faces: z.tuple([drownedBossFaceSchema, drownedAnchormanFaceSchema]),
    abilities: drownedAbilitiesSchema,
    anchormanSummonStances: z.tuple([z.literal("ranged"), z.literal("support")]),
    pendingRuleDetails: z.array(z.string()),
    setup: z.strictObject({
      monsterInitiativeCards: z.literal(2),
      heroInitiativeCards: z.literal(4),
    }),
  })
  .superRefine(({ faces: [boss, anchorman] }, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    if (boss.level !== 1 || boss.rawId !== "monster_large:cove:p009" || boss.life !== 66) {
      fail("Drowned Crew I 大型卡身份或 Life 不符（印刷 p9）");
    }
    if (boss.speed !== 0) fail("Drowned Crew I Speed 应为 0（印刷 p9）");
    if (
      anchorman.level !== 1 ||
      anchorman.rawId !== "monster_medium:cove:p029" ||
      anchorman.life !== 9
    ) {
      fail("Drowned Anchorman I 身份或 Life 不符（印刷 p29）");
    }
    const heave = anchorman.skills[0];
    if (!heave || heave.name !== "Heave To!" || heave.damage !== 3) {
      fail("Anchorman I Heave To! 伤害应为 3（印刷核对）");
    }
  });

export type CoveDrownedCrewContent = z.infer<typeof coveDrownedCrewContentSchema>;
