import type { ApprovedAttack, CoreMonsterAttack } from "../../monsters/core-monster-attacks";
import type { MonsterEffectPlan } from "../../../shared/monsters/monster-effects";

export const TEMPLAR_ACTIONS_PER_ROUND = 2;
export const TEMPLAR_TORMENT_SLOT = 1;
export const TEMPLAR_MIDDLE_ATTACK_SLOT = 2;
export const TEMPLAR_REVELATION_SLOT = 3;

export const TEMPLARS = {
  warlord: {
    id: "monster_large:p014",
    name: "Templar Warlord",
    dodge: 3,
    abilityPage: 26,
    stance: "ranged",
  },
  impaler: {
    id: "monster_large:p015",
    name: "Templar Impaler",
    dodge: 3,
    abilityPage: 28,
    stance: "aggressive",
  },
} as const;

const torment = {
  target: "Crowded",
  range: 2,
  targets: 2,
  crit: 1,
  criticalDamage: 15,
  acc: 11,
  damage: 10,
} as const;
const revelation = {
  target: "Closest",
  range: 1,
  targets: 1,
  crit: 0,
  criticalDamage: 30,
  acc: 11,
  damage: 20,
} as const;
const stress: MonsterEffectPlan["effects"] = [{ type: "stress", scope: "target", amount: 2 }];

export const TEMPLAR_ATTACKS: readonly ApprovedAttack[] = Object.values(TEMPLARS)
  .flatMap(({ id, name }): ApprovedAttack[] => [
    { id, name, level: 3, slot: TEMPLAR_TORMENT_SLOT, skill: "Torment", attack: torment },
    {
      id,
      name,
      level: 3,
      slot: TEMPLAR_REVELATION_SLOT,
      skill: "Revelation",
      attack: revelation,
      effects: stress,
    },
  ])
  .concat([
    {
      id: TEMPLARS.warlord.id,
      name: TEMPLARS.warlord.name,
      level: 3,
      slot: TEMPLAR_MIDDLE_ATTACK_SLOT,
      skill: "Stinger Shot",
      attack: {
        target: "Furthest",
        range: 2,
        targets: 1,
        crit: 2,
        criticalDamage: 14,
        acc: 11,
        damage: 9,
      },
      effects: [
        { type: "status", scope: "target", kind: "blight", duration: 3, amount: 3 },
        { type: "status", scope: "target", kind: "debuff", duration: 2 },
      ],
    },
    {
      id: TEMPLARS.impaler.id,
      name: TEMPLARS.impaler.name,
      level: 3,
      slot: TEMPLAR_MIDDLE_ATTACK_SLOT,
      skill: "Body Slam",
      attack: {
        target: "Closest",
        range: 1,
        targets: 1,
        crit: 2,
        criticalDamage: 9,
        acc: 11,
        damage: 6,
        pitTossOnHit: true,
      },
      effects: [{ type: "status", scope: "target", kind: "stun", duration: 2 }],
    },
  ]);

export function hasTemplarPitToss(attack: CoreMonsterAttack | undefined): boolean {
  return attack !== undefined && "pitTossOnHit" in attack && attack.pitTossOnHit === true;
}
