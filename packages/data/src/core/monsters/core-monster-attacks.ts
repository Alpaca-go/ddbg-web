import { z } from "zod";
import type { MonsterEffectPlan } from "./monster-effects";
import { monsterEffectLines } from "../../shared/monsters/monster-effect-line";

export const coreMonsterAttackSchema = z.strictObject({
  target: z.enum(["Closest", "Most Wounded", "Furthest", "Most Stressed", "Marked -> Furthest"]),
  range: z.int().nonnegative(),
  targets: z.int().min(1).max(4),
  crit: z.int().min(0).max(10),
  criticalDamage: z.int().nonnegative(),
  acc: z.int().nonnegative(),
  damage: z.int().nonnegative(),
});

export type CoreMonsterAttack = z.infer<typeof coreMonsterAttackSchema>;

type ApprovedAttack = {
  id: string;
  name: string;
  slot: number;
  skill: string;
  attack: CoreMonsterAttack;
  printEffect?: {
    y: readonly [number, number];
    effects: MonsterEffectPlan["effects"];
  };
};

const selfPull = { type: "shuffle", scope: "self", direction: "pull", distance: 1 } as const;
const selfPush = { type: "shuffle", scope: "self", direction: "push", distance: 1 } as const;

/** 核心规则书第 19–24 页与 R-048。效果栏用正面提取坐标的纵向区间定位。 */
export const CORE_MONSTER_ATTACKS = [
  {
    id: "monster_medium:p001",
    name: "Bone Soldier",
    slot: 1,
    skill: "Graveyard Slash",
    attack: {
      target: "Most Wounded",
      range: 1,
      targets: 1,
      crit: 1,
      criticalDamage: 9,
      acc: 9,
      damage: 5,
    },
  },
  {
    id: "monster_medium:p004",
    name: "Bone Courtier",
    slot: 2,
    skill: "Knife in the Dark",
    attack: {
      target: "Closest",
      range: 0,
      targets: 1,
      crit: 1,
      criticalDamage: 5,
      acc: 7,
      damage: 3,
    },
  },
  {
    id: "monster_medium:p010",
    name: "Bone Defender",
    slot: 1,
    skill: "Axeblade",
    attack: {
      target: "Closest",
      range: 0,
      targets: 1,
      crit: 1,
      criticalDamage: 6,
      acc: 8,
      damage: 4,
    },
  },
  {
    id: "monster_medium:p001",
    name: "Bone Soldier",
    slot: 2,
    skill: "Graveyard Stumble",
    attack: {
      target: "Furthest",
      range: 1,
      targets: 1,
      crit: 0,
      criticalDamage: 6,
      acc: 5,
      damage: 3,
    },
    printEffect: { y: [90, 99], effects: [selfPull] },
  },
  {
    id: "monster_medium:p004",
    name: "Bone Courtier",
    slot: 1,
    skill: "Tempting Goblet",
    attack: {
      target: "Most Stressed",
      range: 2,
      targets: 1,
      crit: 0,
      criticalDamage: 5,
      acc: 10,
      damage: 3,
    },
    printEffect: { y: [67, 75], effects: [{ type: "stress", scope: "target", amount: 1 }] },
  },
  {
    id: "monster_medium:p010",
    name: "Bone Defender",
    slot: 2,
    skill: "Dead Weight",
    attack: {
      target: "Closest",
      range: 0,
      targets: 1,
      crit: 1,
      criticalDamage: 5,
      acc: 9,
      damage: 3,
    },
    printEffect: {
      y: [74, 82],
      effects: [
        { type: "status", scope: "target", kind: "stun", duration: 2 },
        { type: "shuffle", scope: "target", direction: "push", distance: 1 },
      ],
    },
  },
  {
    id: "monster_medium:p010",
    name: "Bone Defender",
    slot: 3,
    skill: "Clumsy Axeblade",
    attack: {
      target: "Furthest",
      range: 1,
      targets: 1,
      crit: 0,
      criticalDamage: 5,
      acc: 5,
      damage: 3,
    },
    printEffect: { y: [94, 102], effects: [selfPull] },
  },
  {
    id: "monster_medium:p007",
    name: "Bone Arbalist",
    slot: 1,
    skill: "Quarrel",
    attack: {
      target: "Marked -> Furthest",
      range: 2,
      targets: 1,
      crit: 1,
      criticalDamage: 8,
      acc: 9,
      damage: 5,
    },
    printEffect: {
      y: [68, 75],
      effects: [{ type: "damageBonus", condition: "marked", amount: 1 }],
    },
  },
  {
    id: "monster_medium:p007",
    name: "Bone Arbalist",
    slot: 2,
    skill: "Bayonet Jab",
    attack: {
      target: "Closest",
      range: 0,
      targets: 1,
      crit: 0,
      criticalDamage: 5,
      acc: 8,
      damage: 3,
    },
    printEffect: { y: [93, 97], effects: [selfPush] },
  },
] satisfies readonly ApprovedAttack[];

export function coreMonsterEffectPlan(entry: ApprovedAttack): MonsterEffectPlan | undefined {
  const effects = entry.printEffect?.effects;
  if (!effects) return;
  return {
    source: "print_front",
    signatures: monsterEffectLines(effects, `${entry.id} / ${entry.slot}`),
    effects,
  };
}
