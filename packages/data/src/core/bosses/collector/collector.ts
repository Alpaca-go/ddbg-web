import type { ApprovedAttack } from "../../monsters/core-monster-attacks";
import type { ApprovedNoAccSkill } from "../../monsters/core-monster-no-acc";

export const COLLECTOR_ACTIONS_PER_ROUND = 1;
export const COLLECTOR_CURIO_THEFT_MAX_ROLL = 5;
export const COLLECTOR_CAMP_REST_POINTS = 4;
export const COLLECTED_STANCES = {
  manAtArms: "defensive",
  highwayman: "ranged",
  vestal: "support",
} as const;

export const COLLECTOR_COMBAT = [
  {
    level: 1,
    boss: {
      id: "monster_medium:p092",
      dodge: 0,
      show: [0, 2, 9, 1],
      steal: [1, 9, 8, 5],
      heal: 9,
      bleed: 2,
    },
    highwayman: { id: "monster_medium:p095", dodge: 1, life: 11, attack: [1, 11, 9, 7], bleed: 1 },
    manAtArms: { id: "monster_medium:p098", dodge: 1, life: 12, attack: [0, 8, 9, 5] },
    vestal: { id: "monster_medium:p101", dodge: 1, life: 10, heal: 7 },
  },
  {
    level: 2,
    boss: {
      id: "monster_medium:p093",
      dodge: 1,
      show: [0, 3, 10, 2],
      steal: [1, 12, 9, 7],
      heal: 14,
      bleed: 2,
    },
    highwayman: {
      id: "monster_medium:p096",
      dodge: 2,
      life: 15,
      attack: [1, 16, 10, 11],
      bleed: 2,
    },
    manAtArms: { id: "monster_medium:p099", dodge: 2, life: 16, attack: [0, 11, 10, 7] },
    vestal: { id: "monster_medium:p102", dodge: 2, life: 14, heal: 9 },
  },
  {
    level: 3,
    boss: {
      id: "monster_medium:p094",
      dodge: 2,
      show: [0, 5, 11, 3],
      steal: [2, 16, 10, 9],
      heal: 18,
      bleed: 3,
    },
    highwayman: {
      id: "monster_medium:p097",
      dodge: 3,
      life: 21,
      attack: [2, 21, 11, 15],
      bleed: 3,
    },
    manAtArms: { id: "monster_medium:p100", dodge: 3, life: 22, attack: [1, 14, 11, 9] },
    vestal: { id: "monster_medium:p103", dodge: 3, life: 20, heal: 11 },
  },
] as const;

export const COLLECTED_CARDS = COLLECTOR_COMBAT.flatMap(
  ({ level, manAtArms, highwayman, vestal }) => [
    { ...manAtArms, level, name: "Collected Man-at-Arms" },
    { ...highwayman, level, name: "Collected Highwayman" },
    { ...vestal, level, name: "Collected Vestal" },
  ],
);

export const COLLECTOR_HEADERS = [...COLLECTOR_COMBAT.map(({ boss }) => boss), ...COLLECTED_CARDS];

function damage([crit, criticalDamage, acc, damage]: readonly [number, number, number, number]) {
  return { crit, criticalDamage, acc, damage };
}

export const COLLECTOR_ATTACKS: readonly ApprovedAttack[] = COLLECTOR_COMBAT.flatMap(
  ({ level, boss, highwayman, manAtArms }): ApprovedAttack[] => [
    {
      id: boss.id,
      name: "The Collector",
      level,
      slot: 1,
      skill: "Show Collection",
      attack: { target: "Crowded", range: 1, targets: 2, ...damage(boss.show) },
      effects: [{ type: "stress", scope: "target", amount: 1 }],
    },
    {
      id: boss.id,
      name: "The Collector",
      level,
      slot: 2,
      skill: "Life Steal",
      attack: { target: "Crowded", range: 2, targets: 2, ...damage(boss.steal) },
      effects: [
        { type: "heal", scope: "self", amount: boss.heal },
        { type: "status", scope: "target", kind: "bleed", duration: 2, amount: boss.bleed },
        { type: "status", scope: "target", kind: "mark", duration: 2 },
      ],
    },
    {
      id: highwayman.id,
      name: "Collected Highwayman",
      level,
      slot: 1,
      skill: "Headhunt",
      attack: { target: "Furthest", range: 2, targets: 1, ...damage(highwayman.attack) },
      effects: [
        { type: "status", scope: "target", kind: "bleed", duration: 2, amount: highwayman.bleed },
      ],
    },
    {
      id: manAtArms.id,
      name: "Collected Man-at-Arms",
      level,
      slot: 1,
      skill: "Head Knocker",
      attack: { target: "Closest", range: 1, targets: 1, ...damage(manAtArms.attack) },
      effects: [{ type: "status", scope: "target", kind: "stun", duration: 1 }],
    },
  ],
);

export const COLLECTED_VESTAL_SKILLS = COLLECTOR_COMBAT.map(
  ({ level, vestal }) =>
    ({
      id: vestal.id,
      name: "Collected Vestal",
      level,
      slot: 1,
      skill: "Headache",
      rule: { side: "ally", target: "Most Wounded", range: 2 },
      effects: [
        { type: "status", scope: "target", kind: "buff", duration: 2 },
        { type: "heal", scope: "target", amount: vestal.heal },
      ],
    }) satisfies ApprovedNoAccSkill,
);
