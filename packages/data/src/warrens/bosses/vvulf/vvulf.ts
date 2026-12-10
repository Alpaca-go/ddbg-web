import { z } from "zod";
import coreMonsterPool from "../../../../normalized/corebox/monster_pool.json";
import { warrensMonsterAttackSchema } from "../../monsters/monster-rules";
import printed from "../../../../normalized/extension/warrens/vvulf_i.json";
import {
  WARRENS_BOSS_ABILITIES_BACK,
  WARRENS_BOSS_ABILITIES_FRONT,
  WARRENS_MONSTER_LARGE_BACK,
  WARRENS_MONSTER_LARGE_FRONT,
} from "../print";
import { warrensBossTileStubSchema } from "../../tiles/boss-tile";
import { warrensSkillRequiredStancesSchema } from "../swine-prince/skill-stance-groups";
import { monsterStanceGroupsSchema } from "../../../shared/monster-stance";

const stunEffect = z.strictObject({ kind: z.literal("stun"), duration: z.literal(1) });
const stressEffect = z.strictObject({ kind: z.literal("stress"), amount: z.literal(1) });
const guardSelf = z.strictObject({ kind: z.literal("guard"), duration: z.literal(1) });
const coreMonsterByCombatId = new Map(
  coreMonsterPool.cards.map((card) => [card.combatCardId, card]),
);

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
  effects: z.tuple([z.union([stunEffect, stressEffect])]),
});

const vvulfTowerShieldSkillSchema = z.strictObject({
  slot: z.literal(2),
  name: z.literal("Tower Shield"),
  kind: z.literal("nonCombat"),
  requiredStances: warrensSkillRequiredStancesSchema,
  selfEffects: z.tuple([guardSelf]),
});

const vvulfSkillSchema = z.union([vvulfCombatSkillSchema, vvulfTowerShieldSkillSchema]);
const pendingIcon = z.strictObject({ kind: z.literal("pendingIcon"), note: z.string().min(1) });

export const vvulfFaceSchema = z.strictObject({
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

export const warrensVvulfHigherFaceSchema = vvulfFaceSchema.extend({
  skills: z
    .array(
      z.union([
        vvulfCombatSkillSchema.extend({
          effects: z.array(z.union([stunEffect, stressEffect, pendingIcon])),
        }),
        vvulfTowerShieldSkillSchema.extend({ targetEffects: z.array(pendingIcon).min(1) }),
      ]),
    )
    .length(3),
});

export const warrensVvulfIContentSchema = z.strictObject({
  schema: z.literal("ddbg-warrens-vvulf-i-v0"),
  combatReady: z.literal(true),
  runtimeReady: z.literal(true),
  pendingReview: z.tuple([]),
  sources: z.strictObject({
    combatFront: z.literal(WARRENS_MONSTER_LARGE_FRONT),
    combatBack: z.literal(WARRENS_MONSTER_LARGE_BACK),
    abilityFront: z.literal(WARRENS_BOSS_ABILITIES_FRONT),
    abilityBack: z.literal(WARRENS_BOSS_ABILITIES_BACK),
  }),
  faces: z.tuple([
    vvulfFaceSchema.extend({ rawId: z.literal("monster_large:warrens:p002"), level: z.literal(1) }),
  ]),
  abilities: z.strictObject({
    descriptionCardId: z.literal("boss_ability:warrens:p001"),
    combatCardId: z.literal("boss_ability:warrens:p004"),
    actionsPerRound: z.literal(2),
    getThem: z.strictObject({
      fusilierCardId: z.literal("monster_medium:p027"),
      placement: z.literal("targetArea"),
      trigger: z.literal("afterAttack"),
      barrelPlacement: z.literal("ifAbsentIndependentOfFusilier"),
    }),
    towerShield: z.strictObject({
      fusilierCardId: z.literal("monster_medium:p027"),
      placement: z.literal("stanceArea"),
    }),
    ruleSummaries: z.array(z.string()).min(1),
    threats: z.strictObject({
      dungeon: z.strictObject({
        name: z.literal("Brigand Ambush"),
        subtitle: z.literal("Stolen Material I"),
        summary: z.string(),
        recordedOnly: z.literal(false),
        monsterCardIds: z
          .array(z.string().refine((id) => coreMonsterByCombatId.has(id)))
          .min(1)
          .refine((ids) => new Set(ids).size === ids.length),
        markDuration: z.literal(1),
        trigger: z.literal("oncePerSpawnBatch"),
      }),
      hamlet: z.strictObject({
        name: z.literal("Stolen Material I"),
        subtitle: z.literal("Brigand Ambush"),
        summary: z.string(),
        recordedOnly: z.literal(false),
        upgradeGoldIncrease: z.literal(4),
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
export const vvulfIContent = warrensVvulfIContentSchema.parse(printed);

export function canVvulfSummonBrigand(cardId: string, vvulfLevel: number): boolean {
  const monster = coreMonsterByCombatId.get(cardId);
  return (
    monster !== undefined &&
    monster.level <= vvulfLevel &&
    vvulfIContent.abilities.threats.dungeon.monsterCardIds.includes(cardId)
  );
}

export function buildVvulfAttacks(face: z.infer<typeof vvulfFaceSchema>) {
  return face.skills.flatMap((skill) =>
    skill.slot === 2
      ? []
      : [
          warrensMonsterAttackSchema.parse({
            cardId: face.rawId,
            slot: skill.slot,
            name: skill.name,
            target: "Crowded",
            crit: skill.crit,
            criticalDamage: skill.critDamage,
            acc: skill.accuracy,
            damage: skill.damage,
            range: skill.range,
            targets: skill.maxTargets,
            effects: skill.effects.map((effect) =>
              effect.kind === "stress"
                ? { type: "stress", scope: "target", amount: effect.amount }
                : { type: "status", scope: "target", kind: effect.kind, duration: effect.duration },
            ),
          }),
        ],
  );
}

export const VVULF_I_ATTACKS = buildVvulfAttacks(vvulfIContent.faces[0]);
