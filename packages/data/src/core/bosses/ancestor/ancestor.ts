import type { ApprovedAttack } from "../../monsters/core-monster-attacks";
import type { ApprovedNoAccSkill } from "../../monsters/core-monster-no-acc";

export const ANCESTOR_FIRST_FORM = {
  cardId: "monster_medium:p105",
  abilityPage: 34,
  abilityName: "Ancestor 1st Form",
  dodge: 3,
  initiativeCards: 4,
  actionsPerRound: "special",
} as const;

export const ANCESTOR_SECOND_FORM = {
  cardId: "monster_large:p018",
  abilityPage: 35,
  abilityName: "Ancestor 2nd Form",
  dodge: 2,
  initiativeCards: 2,
  actionsPerRound: 2,
  swiftTeleportation: [
    "defensive",
    "defensive",
    "defensive",
    "ranged",
    "ranged",
    "ranged",
    "support",
    "support",
    "support",
    null,
  ],
} as const;

export const ANCESTOR_REFLECTIONS = {
  perfect: "monster_medium:p106",
  imperfect: "monster_medium:p109",
  imperfectDeathWounds: 10,
} as const;

export const ANCESTOR_STARTING_REFLECTIONS = [
  ANCESTOR_REFLECTIONS.perfect,
  ANCESTOR_REFLECTIONS.imperfect,
  ANCESTOR_REFLECTIONS.perfect,
] as const;

export const ANCESTOR_FIRST_FORM_SKILLS = {
  perfectReplication: { slot: 1, lightDelta: -1, summon: ANCESTOR_REFLECTIONS.perfect },
  imperfectReproduction: { slot: 2, stress: 2, summon: ANCESTOR_REFLECTIONS.imperfect },
} as const;

export const TIME_HEALS_ALL = {
  id: ANCESTOR_FIRST_FORM.cardId,
  name: "Ancestor 1",
  level: 3,
  slot: 3,
  skill: "Time Heals All",
  rule: { side: "ally", target: "Most Wounded", range: 1 },
  effects: [{ type: "heal", scope: "target", amount: 10 }],
} as const satisfies ApprovedNoAccSkill;

const secondForm = { id: ANCESTOR_SECOND_FORM.cardId, name: "Ancestor 2", level: 3 } as const;
export const ANCESTOR_SECOND_FORM_ATTACKS = [
  {
    ...secondForm,
    slot: 1,
    skill: "Refashion Them",
    attack: {
      target: "Crowded",
      range: 1,
      targets: 2,
      crit: 2,
      criticalDamage: 16,
      acc: 12,
      damage: 9,
    },
    effects: [
      { type: "status", scope: "target", kind: "bleed", duration: 3, amount: 3 },
      { type: "stress", scope: "target", amount: 1 },
      { type: "light", scope: "target", amount: -1 },
    ],
  },
  {
    ...secondForm,
    slot: 2,
    skill: "Unmake Them All",
    attack: {
      target: "Furthest",
      range: 2,
      targets: 1,
      crit: 1,
      criticalDamage: 8,
      acc: 12,
      damage: 4,
    },
    effects: [
      { type: "status", scope: "target", kind: "bleed", duration: 4, amount: 2 },
      { type: "stress", scope: "target", amount: 1 },
    ],
  },
  {
    ...secondForm,
    slot: 3,
    skill: "Embrace Futility",
    attack: {
      target: "Closest",
      range: 0,
      targets: 1,
      crit: 0,
      criticalDamage: 4,
      acc: 12,
      damage: 2,
    },
    effects: [
      { type: "status", scope: "target", kind: "debuff", duration: 2 },
      { type: "stress", scope: "target", amount: 2 },
      { type: "shuffle", scope: "target", direction: "push", distance: 2 },
    ],
  },
] as const satisfies readonly ApprovedAttack[];

export const REFLECTION_REPRINTS: Readonly<Record<string, string>> = {
  "monster_medium:ADD_014:p001": ANCESTOR_REFLECTIONS.perfect,
  "monster_medium:ADD_014:p003": ANCESTOR_REFLECTIONS.imperfect,
};

const perfect = { id: ANCESTOR_REFLECTIONS.perfect, name: "Perfect Reflection", level: 3 } as const;
const imperfect = {
  id: ANCESTOR_REFLECTIONS.imperfect,
  name: "Imperfect Reflection",
  level: 3,
} as const;
const firstForm = { id: ANCESTOR_FIRST_FORM.cardId, name: "Ancestor 1", level: 3 } as const;
export const ANCESTOR_REPLICATION_ATTACKS: readonly ApprovedAttack[] = [
  {
    ...firstForm,
    slot: ANCESTOR_FIRST_FORM_SKILLS.perfectReplication.slot,
    skill: "Perfect Replication",
    attack: {
      target: "Closest",
      range: 0,
      targets: 1,
      crit: 2,
      criticalDamage: 4,
      acc: 12,
      damage: 2,
    },
  },
  {
    ...firstForm,
    slot: ANCESTOR_FIRST_FORM_SKILLS.imperfectReproduction.slot,
    skill: "Imperfect Reproduction",
    attack: {
      target: "Most Stressed",
      range: 1,
      targets: 1,
      crit: 1,
      criticalDamage: 4,
      acc: 12,
      damage: 2,
    },
    effects: [
      {
        type: "stress",
        scope: "target",
        amount: ANCESTOR_FIRST_FORM_SKILLS.imperfectReproduction.stress,
      },
    ],
  },
];

const reflectionAttacks: readonly ApprovedAttack[] = [
  {
    ...perfect,
    slot: 1,
    skill: "Reunion",
    attack: {
      target: "Marked -> Closest",
      range: 1,
      targets: 1,
      crit: 1,
      criticalDamage: 8,
      acc: 11,
      damage: 5,
    },
    effects: [
      { type: "damageBonus", condition: "marked", amount: 3 },
      { type: "status", scope: "target", kind: "bleed", duration: 3, amount: 2 },
      { type: "stress", scope: "target", amount: 1 },
    ],
  },
  {
    ...perfect,
    slot: 2,
    skill: "We Are the Same",
    attack: {
      target: "Most Stressed",
      range: 2,
      targets: 1,
      crit: 1,
      criticalDamage: 3,
      acc: 12,
      damage: 2,
    },
    effects: [{ type: "stress", scope: "target", amount: 2 }],
  },
  {
    ...imperfect,
    slot: 1,
    skill: "It Chooses",
    attack: {
      target: "Closest",
      range: 1,
      targets: 1,
      crit: 0,
      criticalDamage: 4,
      acc: 11,
      damage: 2,
    },
    effects: [
      { type: "status", scope: "target", kind: "mark", duration: 2 },
      { type: "status", scope: "target", kind: "stun", duration: 1 },
    ],
  },
  {
    ...imperfect,
    slot: 2,
    skill: "We Are the Same",
    attack: {
      target: "Most Stressed",
      range: 2,
      targets: 1,
      crit: 0,
      criticalDamage: 3,
      acc: 12,
      damage: 2,
    },
    effects: [{ type: "stress", scope: "target", amount: 1 }],
  },
];

export const REFLECTION_ATTACKS: readonly ApprovedAttack[] = [
  ...reflectionAttacks,
  ...Object.entries(REFLECTION_REPRINTS).flatMap(([id, original]) =>
    reflectionAttacks.filter((skill) => skill.id === original).map((skill) => ({ ...skill, id })),
  ),
];
