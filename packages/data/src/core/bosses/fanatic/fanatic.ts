import type { ApprovedAttack } from "../../monsters/core-monster-attacks";
import type { MonsterEffectPlan } from "../../../shared/monsters/monster-effects";
import { PYRE_ACTIONS_PER_ROUND } from "./pyre";

export const FANATIC_ACTIONS_PER_ROUND = 3;
export const FANATIC_AND_PYRE_INITIATIVE = FANATIC_ACTIONS_PER_ROUND + PYRE_ACTIONS_PER_ROUND;
export const FANATIC_LYNCH_MOB_WOUNDS_PER_LEVEL = 2;

export const FANATIC_COMBAT = [
  {
    id: "monster_large:p008",
    level: 1,
    dodge: 1,
    condemn: [0, 2, 10, 1],
    strike: [1, 6, 10, 3],
    fury: [0, 7, 10, 5],
  },
  {
    id: "monster_large:p009",
    level: 2,
    dodge: 1,
    condemn: [0, 3, 11, 2],
    strike: [1, 8, 11, 4],
    fury: [0, 9, 11, 7],
  },
  {
    id: "monster_large:p010",
    level: 3,
    dodge: 2,
    condemn: [0, 4, 12, 2],
    strike: [1, 11, 11, 6],
    fury: [0, 14, 11, 10],
  },
] as const;

const condemns: MonsterEffectPlan["effects"] = [
  { type: "status", scope: "self", kind: "buff", duration: 3 },
  { type: "stress", scope: "target", amount: 2 },
];
const strikes: MonsterEffectPlan["effects"] = [
  { type: "status", scope: "target", kind: "stun", duration: 1 },
  { type: "shuffle", scope: "target", direction: "push", distance: 2 },
  { type: "stress", scope: "target", amount: 1 },
];
const furyEffects: MonsterEffectPlan["effects"] = [{ type: "stress", scope: "target", amount: 1 }];

function damage([crit, criticalDamage, acc, damage]: readonly [number, number, number, number]) {
  return { crit, criticalDamage, acc, damage };
}

export const FANATIC_ATTACKS: readonly ApprovedAttack[] = FANATIC_COMBAT.flatMap(
  ({ id, level, condemn, strike, fury }): ApprovedAttack[] => {
    const card = { id, level, name: "Fanatic" };
    return [
      {
        ...card,
        slot: 1,
        skill: "Righteous Condemnation",
        attack: { target: "Crowded", range: 2, targets: 4, ...damage(condemn) },
        effects: condemns,
      },
      {
        ...card,
        slot: 2,
        skill: "Strike the Heretic",
        attack: { target: "Most Stressed", range: 1, targets: 1, ...damage(strike) },
        effects: strikes,
      },
      {
        ...card,
        slot: 3,
        skill: "Fury of the Righteous",
        attack: { target: "Crowded", range: 1, targets: 4, ...damage(fury) },
        effects: furyEffects,
      },
    ];
  },
);
