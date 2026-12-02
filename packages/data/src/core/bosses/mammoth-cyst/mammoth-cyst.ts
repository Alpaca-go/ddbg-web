import type { ApprovedAttack } from "../../monsters/core-monster-attacks";
import type { ApprovedNoAccSkill } from "../../monsters/core-monster-no-acc";

export const MAMMOTH_CYST = {
  id: "monster_large:p016",
  name: "Mammoth Cyst",
  level: 3,
  dodge: 3,
  abilityPage: 30,
  actionsPerRound: 2,
} as const;

export const WHITE_CELL_STALK = {
  id: "monster_medium:p104",
  name: "White Cell Stalk",
  level: 3,
  dodge: 4,
  abilityPage: 31,
  actionsPerRound: 2,
} as const;

export const BULGING_GAZE_SLOT = 1;
export const DIGESTION_SLOT = 2;
export const REVIVIFY_SLOT = 3;
export const RECONSTITUTE_SLOT = 1;
export const DISPLACE_SLOT = 2;
export const TELEPORT_SLOT = 3;

const mammothCyst = { id: MAMMOTH_CYST.id, name: MAMMOTH_CYST.name, level: MAMMOTH_CYST.level };
const whiteCell = {
  id: WHITE_CELL_STALK.id,
  name: WHITE_CELL_STALK.name,
  level: WHITE_CELL_STALK.level,
};

export const MAMMOTH_CYST_ATTACKS: readonly ApprovedAttack[] = [
  {
    ...mammothCyst,
    slot: BULGING_GAZE_SLOT,
    skill: "Bulging Gaze",
    attack: {
      target: "Crowded",
      range: 1,
      targets: 2,
      crit: 0,
      criticalDamage: 14,
      acc: 12,
      damage: 11,
    },
    effects: [
      { type: "status", scope: "target", kind: "debuff", duration: 1 },
      { type: "stress", scope: "target", amount: 1 },
    ],
  },
  {
    ...mammothCyst,
    slot: DIGESTION_SLOT,
    skill: "Digestion",
    attack: {
      target: "Crowded",
      range: 1,
      targets: 2,
      crit: 1,
      criticalDamage: 19,
      acc: 12,
      damage: 10,
    },
    effects: [{ type: "status", scope: "target", kind: "blight", duration: 2, amount: 3 }],
  },
  {
    ...whiteCell,
    slot: DISPLACE_SLOT,
    skill: "Displace",
    attack: {
      target: "Closest",
      range: 1,
      targets: 1,
      crit: 0,
      criticalDamage: 4,
      acc: 12,
      damage: 2,
    },
    effects: [
      { type: "status", scope: "target", kind: "debuff", duration: 2 },
      { type: "shuffle", scope: "target", direction: "push", distance: 2 },
    ],
  },
  {
    ...whiteCell,
    slot: TELEPORT_SLOT,
    skill: "Teleport",
    attack: { target: "Furthest", range: 2, targets: 1, acc: 12 },
    effects: [{ type: "stress", scope: "target", amount: 2 }],
  },
];

export const MAMMOTH_CYST_NO_ACC: readonly ApprovedNoAccSkill[] = [
  {
    ...mammothCyst,
    slot: REVIVIFY_SLOT,
    skill: "Revivify",
    rule: { side: "self", target: "Self" },
    effects: [
      { type: "status", scope: "self", kind: "buff", duration: 2 },
      { type: "heal", scope: "self", amount: 15 },
    ],
  },
  {
    ...whiteCell,
    slot: RECONSTITUTE_SLOT,
    skill: "Reconstitute",
    rule: { side: "ally", target: MAMMOTH_CYST.name, range: 2 },
    effects: [
      { type: "heal", scope: "target", amount: 14 },
      { type: "status", scope: "target", kind: "buff", duration: 2 },
    ],
  },
];
