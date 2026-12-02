import type { ApprovedAttack } from "../../monsters/core-monster-attacks";
import type { MonsterEffectPlan } from "../../../shared/monsters/monster-effects";

export const PROPHET_ACTIONS_PER_ROUND = 3;
export const PROPHET_WOODEN_PEW_INDICES = [0, 1, 2, 3] as const;
export const PROPHET_WOODEN_PEW_COUNT = PROPHET_WOODEN_PEW_INDICES.length;
export const PROPHET_RUBBLE_SKILL_SLOT = 3;

const eyeOnYouEffects: MonsterEffectPlan["effects"] = [
  { type: "status", scope: "target", kind: "stun", duration: 2 },
  { type: "stress", scope: "target", amount: 1 },
];

export const PROPHET_COMBAT = [
  {
    id: "monster_large:p005",
    level: 1,
    dodge: 0,
    blight: 1,
    crit: 0,
    criticalDamage: 2,
    eyeAcc: 9,
    fulminateAcc: 8,
    damage: 1,
    rubble: [14, 8, 9],
  },
  {
    id: "monster_large:p006",
    level: 2,
    dodge: 1,
    blight: 2,
    crit: 1,
    criticalDamage: 3,
    eyeAcc: 10,
    fulminateAcc: 9,
    damage: 2,
    rubble: [19, 9, 12],
  },
  {
    id: "monster_large:p007",
    level: 3,
    dodge: 3,
    blight: 3,
    crit: 1,
    criticalDamage: 5,
    eyeAcc: 11,
    fulminateAcc: 10,
    damage: 3,
    rubble: [24, 10, 16],
  },
] as const;

export const PROPHET_ATTACKS: readonly ApprovedAttack[] = PROPHET_COMBAT.flatMap(
  ({
    id,
    level,
    crit,
    criticalDamage,
    eyeAcc,
    fulminateAcc,
    damage,
    blight,
    rubble,
  }): ApprovedAttack[] => {
    const card = { id, level, name: "Prophet" };
    return [
      {
        ...card,
        slot: 1,
        skill: "Eye on You",
        attack: {
          target: "Crowded",
          range: 1,
          targets: 2,
          crit,
          criticalDamage,
          acc: eyeAcc,
          damage,
        },
        effects: eyeOnYouEffects,
      },
      {
        ...card,
        slot: 2,
        skill: "Fulminate",
        attack: {
          target: "Crowded",
          range: 1,
          targets: 4,
          crit,
          criticalDamage,
          acc: fulminateAcc,
          damage,
        },
        effects: [{ type: "status", scope: "target", kind: "blight", duration: 3, amount: blight }],
      },
      {
        ...card,
        slot: PROPHET_RUBBLE_SKILL_SLOT,
        skill: "Rubble of Ruin",
        attack: {
          target: "Special",
          crit: 0,
          criticalDamage: rubble[0],
          acc: rubble[1],
          damage: rubble[2],
        },
      },
    ];
  },
);
