import { z } from "zod";

const PRINT = "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_05_EN_COVE/";
const status = z.enum(["stun", "bleed", "blight", "debuff", "shuffle", "disease"]);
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
      z.strictObject({ kind: z.literal("debuff"), duration: z.int().positive() }),
      z.strictObject({ kind: z.literal("disease") }),
      z.strictObject({ kind: z.literal("buff"), amount: z.int() }),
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
  speed: z.int().nonnegative(),
  dodge: z.int().nonnegative(),
  resistances: z.array(status),
  immunities: z.array(status),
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
    pendingRuleDetails: z.array(z.string()),
    setup: z.strictObject({
      monsterInitiativeCards: z.literal(1),
      heroInitiativeCards: z.literal(4),
      shamblerStance: z.literal("aggressive"),
      tentacleStance: z.literal("aggressive"),
    }),
  })
  .superRefine(({ faces: [boss, tentacle] }, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    if (
      boss.role !== "shambler" ||
      boss.rawId !== "monster_large:cove:p003" ||
      tentacle.role !== "tentacle" ||
      tentacle.rawId !== "monster_medium:cove:p023" ||
      boss.life !== 60 ||
      boss.speed !== 0 ||
      tentacle.life !== 6 ||
      tentacle.speed !== 2
    )
      fail("Shambler I 卡面身份或主属性不符");
    if (
      boss.types.join() !== "eldritch,large" ||
      tentacle.types.join() !== "eldritch,small" ||
      boss.resistances.join() !== "stun,bleed,blight,shuffle" ||
      boss.immunities.join() !== "debuff"
    )
      fail("Shambler I 抗性／免疫不符");
    if (boss.skills.length !== 3 || tentacle.skills.length !== 1) fail("Shambler I 技能数量不符");
  });

export type CoveShamblerContent = z.infer<typeof coveShamblerContentSchema>;
