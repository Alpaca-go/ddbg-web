import { warrensMonsterProfileRuleSchema } from "./monster-rules";
import type { z } from "zod";

type WarrensMonsterProfileInput = z.input<typeof warrensMonsterProfileRuleSchema>;

const all = ["aggressive", "defensive", "ranged", "support"] as const;
const melee = ["aggressive", "defensive"] as const;
const rangedSupport = ["ranged", "support"] as const;

function profile(base: WarrensMonsterProfileInput) {
  return warrensMonsterProfileRuleSchema.parse(base);
}

/** 生命／闪避／速度／抗性／免疫按 Kyries 裁定表；速度＝蓝色鞋印枚数。 */
export const WARRENS_MONSTER_PROFILES = [
  profile({
    cardId: "monster_medium:warrens:p001",
    name: "Swine Chopper",
    life: 14,
    pages: [1, 2, 3],
    level: 1,
    dodge: 0,
    speed: 1,
    stanceSlots: 2,
    resistances: ["blight"],
    shuffleResist: true,
    stanceGroups: [
      {
        stances: [...melee],
        rollTable: [
          { min: 1, max: 8, skill: 1 },
          { min: 9, max: 10, skill: 2 },
        ],
      },
      { stances: [...rangedSupport], skill: 2 },
    ],
  }),
  profile({
    cardId: "monster_medium:warrens:p004",
    name: "Swine Slasher",
    life: 6,
    pages: [4, 5, 6],
    level: 1,
    dodge: 1,
    speed: 2,
    stanceSlots: 1,
    resistances: ["bleed"],
    stanceGroups: [{ stances: [...all], skill: 1 }],
  }),
  profile({
    cardId: "monster_medium:warrens:p007",
    name: "Swine Wretch",
    life: 9,
    pages: [7, 8, 9],
    level: 1,
    dodge: 1,
    speed: 3,
    stanceSlots: 1,
    resistances: ["blight"],
    stanceGroups: [{ stances: [...all], skill: 1 }],
  }),
  profile({
    cardId: "monster_medium:warrens:p010",
    name: "Swine Drummer",
    life: 10,
    pages: [10, 11, 12],
    level: 1,
    dodge: 0,
    speed: 2,
    stanceSlots: 2,
    resistances: ["blight"],
    stanceGroups: [
      {
        stances: [...all],
        rollTable: [
          { min: 1, max: 5, skill: 1 },
          { min: 6, max: 10, skill: 2 },
        ],
      },
    ],
  }),
  profile({
    cardId: "monster_medium:warrens:p013",
    name: "Carrion Eater",
    life: 6,
    pages: [13, 14, 15],
    level: 1,
    dodge: 0,
    speed: 2,
    stanceSlots: 1,
    resistances: ["bleed"],
    immunities: ["blight"],
    stanceGroups: [{ stances: [...all], skill: 1 }],
  }),
  profile({
    cardId: "monster_medium:warrens:p018",
    name: "Swine Skiver",
    life: 33,
    pages: [18, 19],
    level: 3,
    dodge: 3,
    speed: 3,
    stanceSlots: 1,
    resistances: ["stun", "blight"],
    stanceGroups: [
      { stances: ["aggressive"], skill: 3 },
      {
        stances: ["defensive"],
        rollTable: [
          { min: 1, max: 4, skill: 1 },
          { min: 5, max: 8, skill: 2 },
          { min: 9, max: 10, skill: 3 },
        ],
      },
      {
        stances: ["ranged", "support"],
        rollTable: [
          { min: 1, max: 5, skill: 1 },
          { min: 6, max: 10, skill: 2 },
        ],
      },
    ],
  }),
  profile({
    cardId: "monster_large:warrens:p001",
    name: "Swinetaur",
    life: 40,
    pages: [1],
    level: 2,
    dodge: 1,
    speed: 1,
    stanceSlots: 2,
    resistances: ["stun"],
    shuffleImmune: true,
    stanceGroups: [
      { stances: [...melee], skill: 3 },
      {
        stances: ["ranged", "support"],
        rollTable: [
          { min: 1, max: 5, skill: 1 },
          { min: 6, max: 10, skill: 2 },
        ],
      },
    ],
  }),
  profile({
    cardId: "monster_large:warrens:p008",
    name: "Large Carrion Eater",
    life: 33,
    pages: [8],
    level: 2,
    dodge: 1,
    speed: 1,
    stanceSlots: 2,
    resistances: ["bleed"],
    shuffleResist: true,
    immunities: ["blight"],
    stanceGroups: [
      {
        stances: [...all],
        rollTable: [
          { min: 1, max: 5, skill: 1 },
          { min: 6, max: 10, skill: 2 },
        ],
      },
    ],
  }),
];
