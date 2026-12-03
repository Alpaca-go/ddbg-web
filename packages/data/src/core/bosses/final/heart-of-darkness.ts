import type { ApprovedAttack } from "../../monsters/core-monster-attacks";

export const HEART_OF_DARKNESS = {
  cardId: "monster_large:p020",
  name: "Heart of Darkness",
  level: 3,
  abilityPage: 37,
  dodge: 3,
  speed: 0,
  initiativeCards: 2,
  actionsPerRound: 2,
} as const;

const identity = {
  id: HEART_OF_DARKNESS.cardId,
  name: HEART_OF_DARKNESS.name,
  level: HEART_OF_DARKNESS.level,
};
const range = { range: 10, rangeMinimum: 0 } as const;
export const HEART_OF_DARKNESS_ATTACKS = [
  {
    ...identity,
    slot: 1,
    skill: "Know This",
    attack: {
      target: "Crowded",
      ...range,
      targets: 4,
      crit: 1,
      criticalDamage: 3,
      acc: 12,
      damage: 2,
    },
    effects: [
      { type: "stress", scope: "target", amount: 3 },
      { type: "light", scope: "target", amount: -1 },
    ],
  },
  {
    ...identity,
    slot: 2,
    skill: "Puncture",
    attack: {
      target: "Closest",
      ...range,
      targets: 1,
      crit: 2,
      criticalDamage: 18,
      acc: 12,
      damage: 14,
    },
    effects: [
      { type: "status", scope: "target", kind: "bleed", amount: 3, duration: 3 },
      { type: "stress", scope: "target", amount: 1 },
    ],
  },
  {
    ...identity,
    slot: 3,
    skill: "Dissolution",
    attack: {
      target: "Furthest",
      ...range,
      targets: 1,
      crit: 2,
      criticalDamage: 18,
      acc: 12,
      damage: 14,
    },
    effects: [
      { type: "status", scope: "target", kind: "stun", duration: 1 },
      { type: "status", scope: "target", kind: "blight", amount: 3, duration: 3 },
      { type: "stress", scope: "target", amount: 1 },
    ],
  },
] as const satisfies readonly ApprovedAttack[];

export const IMPENDING_DOOM_ROLL_TABLE = [
  { min: 1, max: 4, skill: HEART_OF_DARKNESS_ATTACKS[0].slot },
  { min: 5, max: 7, skill: HEART_OF_DARKNESS_ATTACKS[1].slot },
  { min: 8, max: 10, skill: HEART_OF_DARKNESS_ATTACKS[2].slot },
] as const;
