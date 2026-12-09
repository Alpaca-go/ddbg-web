import { z } from "zod";
import {
  WARRENS_BOSS_ABILITIES_BACK,
  WARRENS_BOSS_ABILITIES_FRONT,
  WARRENS_MONSTER_MEDIUM_BACK,
  WARRENS_MONSTER_MEDIUM_FRONT,
} from "../print";
import { warrensBossTileStubSchema } from "../../tiles/boss-tile";
import { warrensSkillRequiredStancesSchema } from "../swine-prince/skill-stance-groups";

const bleedEffect = z.strictObject({
  kind: z.literal("bleed"),
  amount: z.int().positive(),
  duration: z.int().positive(),
});
const blightEffect = z.strictObject({
  kind: z.literal("blight"),
  amount: z.int().positive(),
  duration: z.int().positive(),
});
const stunEffect = z.strictObject({ kind: z.literal("stun"), duration: z.literal(1) });

const fleshDamageSkillSchema = z.strictObject({
  slot: z.literal(1),
  name: z.enum(["Maws of Life", "Bone Zephyr", "Undulating Invasion"]),
  rollKind: z.literal("damage"),
  target: z.enum(["closest", "mostStressed", "furthest"]),
  range: z.int().nonnegative(),
  maxTargets: z.literal(1),
  crit: z.int().nonnegative(),
  critDamage: z.int().nonnegative(),
  accuracy: z.int().nonnegative(),
  damage: z.int().nonnegative(),
  requiredStances: warrensSkillRequiredStancesSchema,
  effects: z.array(z.union([bleedEffect, blightEffect, stunEffect])).max(1),
});

const fleshHealSkillSchema = z.strictObject({
  slot: z.literal(1),
  name: z.literal("Sanguine Stroke"),
  rollKind: z.literal("heal"),
  target: z.literal("closestMonster"),
  rangeMin: z.int().nonnegative(),
  rangeMax: z.int().nonnegative(),
  maxTargets: z.literal(1),
  crit: z.int().nonnegative(),
  critHeal: z.int().nonnegative(),
  accuracy: z.int().nonnegative(),
  heal: z.int().nonnegative(),
  requiredStances: warrensSkillRequiredStancesSchema,
  effects: z.array(z.never()),
});

const fleshSkillSchema = z.union([fleshDamageSkillSchema, fleshHealSkillSchema]);

const fleshPartSchema = z.strictObject({
  role: z.enum(["head", "bone", "heart", "butt"]),
  rawId: z.string().regex(/^monster_medium:warrens:p0(2[3-9]|3[0-4])$/),
  face: z.literal("front"),
  name: z.string().min(1),
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  types: z.tuple([z.literal("eldritch")]),
  stanceSlots: z.literal(1),
  sharedLife: z.int().positive(),
  speed: z.int().nonnegative(),
  dodge: z.int().nonnegative(),
  resistances: z.array(z.enum(["stun", "bleed", "blight", "debuff"])),
  immunities: z.array(z.enum(["stun", "shuffle", "bleed", "blight", "debuff"])),
  skills: z.array(fleshSkillSchema).length(1),
  selection: z.array(z.strictObject({ min: z.literal(1), max: z.literal(10), slot: z.literal(1) })),
});

export const warrensFleshIContentSchema = z.strictObject({
  schema: z.literal("ddbg-warrens-flesh-i-v0"),
  combatReady: z.literal(false),
  runtimeReady: z.literal(false),
  pendingReview: z.array(z.string()).min(1),
  sources: z.strictObject({
    combatFront: z.literal(WARRENS_MONSTER_MEDIUM_FRONT),
    combatBack: z.literal(WARRENS_MONSTER_MEDIUM_BACK),
    abilityFront: z.literal(WARRENS_BOSS_ABILITIES_FRONT),
    abilityBack: z.literal(WARRENS_BOSS_ABILITIES_BACK),
  }),
  oneBodySharedLife: z.literal(93),
  faces: z.array(fleshPartSchema).length(4),
  abilities: z.strictObject({
    descriptionCardId: z.literal("boss_ability:warrens:p013"),
    combatCardId: z.literal("boss_ability:warrens:p016"),
    actionsPerRound: z.literal(4),
    ruleSummaries: z.array(z.string()).min(1),
    threats: z.strictObject({
      dungeon: z.strictObject({
        name: z.literal("Big Troubles"),
        subtitle: z.literal("Creeping Sickness I"),
        summary: z.string(),
        runtimeNote: z.literal("recordedOnly"),
      }),
      hamlet: z.strictObject({
        name: z.literal("Creeping Sickness I"),
        subtitle: z.literal("Big Troubles"),
        summary: z.string(),
        runtimeNote: z.literal("recordedOnly"),
      }),
    }),
    dungeonThreatHigher: z.strictObject({
      II: z.strictObject({
        name: z.literal("Bigger Troubles"),
        subtitle: z.literal("Creeping Sickness II"),
        drawUntilLargeMonster: z.literal(true),
        implementDraw: z.literal(false),
      }),
      III: z.strictObject({
        name: z.literal("Huge Troubles"),
        subtitle: z.literal("Creeping Sickness III"),
        drawUntilLargeMonster: z.literal(true),
        implementDraw: z.literal(false),
      }),
    }),
  }),
  setup: z.strictObject({
    rule: z.literal("Warrens W4"),
    partStances: z.strictObject({
      head: z.literal("aggressive"),
      bone: z.literal("defensive"),
      heart: z.literal("ranged"),
      butt: z.literal("support"),
    }),
    monsterInitiativeCards: z.literal(4),
    heroInitiativeCards: z.literal(4),
  }),
  tile: warrensBossTileStubSchema,
});

export type WarrensFleshIContent = z.infer<typeof warrensFleshIContentSchema>;
