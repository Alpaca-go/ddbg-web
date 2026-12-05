import { z } from "zod";

const PRINT = "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_05_EN_COVE/";
const verifiedResistance = z.enum(["bleed", "blight", "debuff"]);
const shamblerImmunity = z.enum(["stun", "shuffle"]);
const tentacleResistance = z.enum(["stun"]);

const skill = z.strictObject({
  slot: z.int().min(1).max(3),
  name: z.string().min(1),
  target: z.enum(["crowded", "mostStressed"]),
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
      z.strictObject({ kind: z.literal("summon") }),
      z.strictObject({
        kind: z.literal("stun"),
        duration: z.int().positive(),
      }),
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

export const coveShamblerCombatFaceSchema = z.strictObject({
  role: z.enum(["shambler", "tentacle"]),
  rawId: z.enum(["monster_large:cove:p003", "monster_medium:cove:p023"]),
  face: z.literal("front"),
  name: z.string().min(1),
  level: z.literal(1),
  types: z.array(z.enum(["eldritch", "large", "small"])),
  stanceSlots: z.union([z.literal(1), z.literal(2)]),
  life: z.int().positive(),
  speed: z.literal(1).or(z.literal(3)),
  dodge: z.int().nonnegative(),
  resistances: z.array(verifiedResistance).or(z.array(tentacleResistance)),
  immunities: z.array(shamblerImmunity).or(z.array(z.never())),
  selection: z.array(
    z.strictObject({
      min: z.int().min(1).max(10),
      max: z.int().min(1).max(10),
      slot: z.int().min(1).max(3),
    }),
  ),
  skills: z.array(skill),
});

export const coveShamblerContentSchema = z
  .strictObject({
    schema: z.literal("ddbg-cove-shambler-i-v1"),
    combatReady: z.literal(true),
    sources: z.strictObject({
      combatLargeFront: z.literal(`${PRINT}DD_EN_COVE_CARDS_140x140_monster_large_FRONT.pdf`),
      combatMediumFront: z.literal(`${PRINT}DD_EN_COVE_CARDS_70_120_monsters_medium_FRONT.pdf`),
      abilityFront: z.literal(`${PRINT}DD_EN_COVE_CARDS_70_120_Boss_Abilities_FRONT.pdf`),
      abilityBack: z.literal(`${PRINT}DD_EN_COVE_CARDS_70_120_Boss_Abilities_BACK.pdf`),
    }),
    roomId: z.literal("room:cove:11"),
    faces: z.tuple([coveShamblerCombatFaceSchema, coveShamblerCombatFaceSchema]),
    abilities: z.strictObject({
      descriptionCardId: z.literal("boss_ability:cove:p001"),
      combatCardId: z.literal("boss_ability:cove:p004"),
      actionsPerRound: z.literal(1),
      absoluteDarknessBattleLight: z.literal(0),
      battleStartTentacleCap: z.literal(2),
      threats: z.strictObject({
        dungeon: z.strictObject({
          name: z.literal("Thick Darkness"),
          lightDropOnDungeonEntry: z.literal(1),
        }),
        hamlet: z.strictObject({
          name: z.literal("Unfortunate Events"),
          hamletEventDrawCount: z.literal(2),
        }),
      }),
    }),
    altar: z.strictObject({
      triggerTileSections: z.tuple([z.literal("C"), z.literal("I")]),
      actionCost: z.literal(1),
      lightGain: z.literal(1),
    }),
    pendingRuleDetails: z.array(z.string()),
    setup: z.strictObject({
      monsterInitiativeCards: z.literal(1),
      heroInitiativeCards: z.literal(4),
      shamblerOpeningStances: z.tuple([z.literal("aggressive"), z.literal("defensive")]),
      tentacleOpeningStances: z.tuple([z.literal("ranged"), z.literal("support")]),
    }),
  })
  .superRefine(({ faces: [boss, tentacle], setup }, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    if (
      boss.role !== "shambler" ||
      boss.rawId !== "monster_large:cove:p003" ||
      tentacle.role !== "tentacle" ||
      tentacle.rawId !== "monster_medium:cove:p023" ||
      boss.life !== 60 ||
      boss.dodge !== 0 ||
      boss.speed !== 1 ||
      tentacle.life !== 6 ||
      tentacle.dodge !== 2 ||
      tentacle.speed !== 3
    )
      fail("Shambler I 卡面身份、speed 或 dodge/life 不符（t66u）");
    if (
      boss.types.join() !== "eldritch,large" ||
      tentacle.types.join() !== "eldritch,small" ||
      boss.resistances.join() !== "blight,bleed,debuff" ||
      boss.immunities.join() !== "stun,shuffle" ||
      tentacle.resistances.join() !== "stun" ||
      tentacle.immunities.length
    )
      fail("Shambler I 抗性／免疫分栏不符（t66u）");
    if (boss.skills.length !== 3 || tentacle.skills.length !== 1) fail("Shambler I 技能数量不符");
    if (setup.shamblerOpeningStances.join() !== "aggressive,defensive") {
      fail("开战 Shambler 须占 aggressive+defensive");
    }
    if (setup.tentacleOpeningStances.join() !== "ranged,support") {
      fail("开战触手须占 ranged+support");
    }
  });

export type CoveShamblerContent = z.infer<typeof coveShamblerContentSchema>;
