import type { ApprovedAttack } from "../../monsters/core-monster-attacks";

export const SHUFFLING_HORROR = {
  id: "monster_large:p017",
  name: "Shuffling Horror",
  dodge: 3,
  abilityPage: 33,
  actionsPerRound: 2,
} as const;

export const SHUFFLING_HORROR_SUPPORT = {
  cultistPriest: { id: "monster_medium:p072", name: "Cultist Priest" },
  malignantGrowth: { id: "monster_medium:p075", name: "Malignant Growth" },
} as const;

export const SHUFFLING_HORROR_SUMMON_IDS = [
  SHUFFLING_HORROR_SUPPORT.cultistPriest.id,
  SHUFFLING_HORROR_SUPPORT.malignantGrowth.id,
] as const;

export const LACERATE_SLOT = 1;
export const UNDULATIONS_SLOT = 2;
export const ECHOING_DISASSEMBLY_SLOT = 3;

export const ECHOING_STRESS = { type: "stress", scope: "target", amount: 2 } as const;
export const ECHOING_LIGHT = { type: "light", scope: "target", amount: -1 } as const;

const card = { id: SHUFFLING_HORROR.id, name: SHUFFLING_HORROR.name, level: 3 } as const;
export const SHUFFLING_HORROR_ATTACKS: readonly ApprovedAttack[] = [
  {
    ...card,
    slot: LACERATE_SLOT,
    skill: "Lacerate",
    attack: {
      target: "Closest",
      range: 1,
      targets: 1,
      crit: 1,
      criticalDamage: 11,
      acc: 11,
      damage: 7,
    },
    effects: [{ type: "status", scope: "target", kind: "bleed", duration: 3, amount: 3 }],
  },
  {
    ...card,
    slot: UNDULATIONS_SLOT,
    skill: "Undulations",
    attack: {
      target: "Crowded",
      range: 1,
      targets: 4,
      crit: 0,
      criticalDamage: 2,
      acc: 11,
      damage: 1,
      shufflingHorrorEffect: "rearrangeHeroStances",
    },
  },
  {
    ...card,
    slot: ECHOING_DISASSEMBLY_SLOT,
    skill: "Echoing Disassembly",
    attack: {
      target: "Crowded",
      range: 1,
      targets: 4,
      crit: 1,
      criticalDamage: 4,
      acc: 12,
      damage: 2,
      shufflingHorrorEffect: "summonMissingSupports",
    },
    effects: [ECHOING_STRESS, ECHOING_LIGHT],
  },
];
