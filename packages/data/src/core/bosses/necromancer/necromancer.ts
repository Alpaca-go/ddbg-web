import type { ApprovedAttack } from "../../monsters/core-monster-attacks";
import type { MonsterEffectPlan } from "../../../shared/monsters/monster-effects";

export const NECROMANCER_ACTIONS_PER_ROUND = 1;
export const NECROMANCER_SUMMON_PLACEMENT = "targetArea";

export const NECROMANCER_COMBAT = {
  1: {
    cardId: "monster_medium:p089",
    dodge: 0,
    summon: { cardId: "monster_medium:p040", name: "Bone Rabble", entityKey: "rabble" },
    acc: 10,
    damage: [
      [9, 6],
      [7, 5],
    ],
  },
  2: {
    cardId: "monster_medium:p090",
    dodge: 1,
    summon: { cardId: "monster_medium:p001", name: "Bone Soldier", entityKey: "soldier" },
    acc: 11,
    damage: [
      [12, 8],
      [9, 6],
    ],
  },
  3: {
    cardId: "monster_medium:p091",
    dodge: 3,
    summon: { cardId: "monster_medium:p013", name: "Bone Spearman", entityKey: "spearman" },
    acc: 12,
    damage: [
      [16, 10],
      [11, 8],
    ],
  },
} as const;

export const NECROMANCER_ARMY = {
  cardId: "monster_large:p001",
  name: "Bone Captain",
  stanceSlots: 2,
} as const;

const selfPush = {
  type: "shuffle",
  scope: "self",
  direction: "push",
  distance: 1,
} as const;
const pressure = { type: "stress", scope: "target", amount: 2 } as const;
const skillEffects: MonsterEffectPlan["effects"] = [selfPush];

export const NECROMANCER_ATTACKS: readonly ApprovedAttack[] = ([1, 2, 3] as const).flatMap(
  (level): ApprovedAttack[] => {
    const { cardId, summon, acc, damage } = NECROMANCER_COMBAT[level];
    const card = { id: cardId, name: "Necromancer", level, summonName: summon.name };
    const target = "Crowded";
    const summonOnHit = NECROMANCER_SUMMON_PLACEMENT;
    return [
      ...(["The Flesh is Willing", "The Crawling Dead"] as const).map(
        (skill, index): ApprovedAttack => ({
          ...card,
          slot: index + 1,
          skill,
          attack: {
            target,
            range: index + 1,
            targets: 2,
            summonOnHit,
            crit: 1,
            criticalDamage: damage[index]![0],
            acc,
            damage: damage[index]![1],
          },
          effects: skillEffects,
        }),
      ),
      {
        ...card,
        slot: 3,
        skill: "Six Feet Under",
        attack: { target, range: 2, targets: 4, summonOnHit, acc },
        effects: [...skillEffects, pressure],
      },
    ];
  },
);
