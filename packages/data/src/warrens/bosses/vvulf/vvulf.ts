import { z } from "zod";
import {
  WARRENS_BOSS_ABILITIES_BACK,
  WARRENS_BOSS_ABILITIES_FRONT,
  WARRENS_MONSTER_LARGE_BACK,
  WARRENS_MONSTER_LARGE_FRONT,
} from "../print";
import { warrensBossTileStubSchema } from "../../tiles/boss-tile";
import { warrensSkillRequiredStancesSchema } from "../swine-prince/skill-stance-groups";
import { monsterStanceGroupsSchema } from "../../../shared/monster-stance";

const pendingIcon = z.strictObject({ kind: z.literal("pendingIcon"), note: z.string().min(1) });
const stunEffect = z.strictObject({ kind: z.literal("stun"), duration: z.literal(1) });
const stressEffect = z.strictObject({ kind: z.literal("stress"), amount: z.literal(1) });
const guardSelf = z.strictObject({ kind: z.literal("guard"), duration: z.literal(1) });

const vvulfCombatSkillSchema = z.strictObject({
  slot: z.union([z.literal(1), z.literal(3)]),
  name: z.enum(["Get Them!", "Warcry"]),
  target: z.literal("crowded"),
  range: z.int().positive(),
  maxTargets: z.literal(2),
  crit: z.int().nonnegative(),
  critDamage: z.int().nonnegative(),
  accuracy: z.int().nonnegative(),
  damage: z.int().nonnegative(),
  requiredStances: warrensSkillRequiredStancesSchema,
  effects: z.array(z.union([pendingIcon, stunEffect, stressEffect])),
});

const vvulfTowerShieldSkillSchema = z.strictObject({
  slot: z.literal(2),
  name: z.literal("Tower Shield"),
  kind: z.literal("nonCombat"),
  requiredStances: warrensSkillRequiredStancesSchema,
  selfEffects: z.tuple([guardSelf]),
  targetEffects: z.array(pendingIcon).min(1),
});

const vvulfSkillSchema = z.union([vvulfCombatSkillSchema, vvulfTowerShieldSkillSchema]);

const vvulfFaceSchema = z.strictObject({
  role: z.literal("vvulf"),
  rawId: z.enum([
    "monster_large:warrens:p002",
    "monster_large:warrens:p003",
    "monster_large:warrens:p004",
  ]),
  face: z.literal("front"),
  name: z.literal("Brigand Vvulf"),
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  types: z.tuple([z.literal("human"), z.literal("large")]),
  stanceSlots: z.literal(2),
  life: z.int().positive(),
  speed: z.int().nonnegative(),
  dodge: z.int().nonnegative(),
  resistances: z.tuple([z.literal("blight"), z.literal("bleed")]),
  immunities: z.tuple([z.literal("stun"), z.literal("shuffle")]),
  skills: z.array(vvulfSkillSchema).length(3),
  stanceGroups: monsterStanceGroupsSchema,
});

export const warrensVvulfIContentSchema = z.strictObject({
  schema: z.literal("ddbg-warrens-vvulf-i-v0"),
  combatReady: z.literal(false),
  runtimeReady: z.literal(false),
  pendingReview: z.array(z.string()).min(1),
  sources: z.strictObject({
    combatFront: z.literal(WARRENS_MONSTER_LARGE_FRONT),
    combatBack: z.literal(WARRENS_MONSTER_LARGE_BACK),
    abilityFront: z.literal(WARRENS_BOSS_ABILITIES_FRONT),
    abilityBack: z.literal(WARRENS_BOSS_ABILITIES_BACK),
  }),
  faces: z.tuple([vvulfFaceSchema]),
  abilities: z.strictObject({
    descriptionCardId: z.literal("boss_ability:warrens:p001"),
    combatCardId: z.literal("boss_ability:warrens:p004"),
    actionsPerRound: z.literal(2),
    ruleSummaries: z.array(z.string()).min(1),
    threats: z.strictObject({
      dungeon: z.strictObject({
        name: z.literal("Brigand Ambush"),
        subtitle: z.literal("Stolen Material I"),
        summary: z.string(),
        recordedOnly: z.literal(true),
      }),
      hamlet: z.strictObject({
        name: z.literal("Stolen Material I"),
        subtitle: z.literal("Brigand Ambush"),
        summary: z.string(),
        recordedOnly: z.literal(true),
      }),
    }),
    barrelOBombs: z.strictObject({
      miniatureNote: z.literal(true),
      removeAndDamage: z.literal(10),
    }),
  }),
  setup: z.strictObject({
    rule: z.literal("Warrens W4"),
    vvulfStance: z.literal("aggressive"),
    monsterInitiativeCards: z.literal(2),
    heroInitiativeCards: z.literal(4),
  }),
  tile: warrensBossTileStubSchema,
});

export type WarrensVvulfIContent = z.infer<typeof warrensVvulfIContentSchema>;
