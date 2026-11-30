import { z } from "zod";

export const coreMonsterAttackSchema = z.strictObject({
  target: z.enum(["Closest", "Most Wounded"]),
  range: z.int().nonnegative(),
  targets: z.int().min(1).max(4),
  crit: z.int().min(0).max(10),
  criticalDamage: z.int().nonnegative(),
  acc: z.int().nonnegative(),
  damage: z.int().nonnegative(),
});

export type CoreMonsterAttack = z.infer<typeof coreMonsterAttackSchema>;

/** 核心规则书第 19、24 页。仅登记这批已核对的纯伤害技能。 */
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
] as const satisfies readonly {
  id: string;
  name: string;
  slot: number;
  skill: string;
  attack: CoreMonsterAttack;
}[];
