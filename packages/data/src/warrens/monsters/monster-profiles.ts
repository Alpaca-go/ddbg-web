import { warrensMonsterProfileRuleSchema } from "./monster-rules";

const all = ["aggressive", "defensive", "ranged", "support"] as const;
const melee = ["aggressive", "defensive"] as const;
const rangedSupport = ["ranged", "support"] as const;

/** 所需位置与骰表按 Kyries 审阅稿；速度取自卡面 footer 骰点前的末位数字（未列入九列）。 */
export const WARRENS_MONSTER_PROFILES = [
  warrensMonsterProfileRuleSchema.parse({
    cardId: "monster_medium:warrens:p001",
    name: "Swine Chopper",
    life: 14,
    pages: [1, 2, 3],
    level: 1,
    dodge: 0,
    speed: 2,
    stanceSlots: 2,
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
  warrensMonsterProfileRuleSchema.parse({
    cardId: "monster_medium:warrens:p004",
    name: "Swine Slasher",
    life: 6,
    pages: [4, 5, 6],
    level: 1,
    dodge: 1,
    speed: 1,
    stanceSlots: 1,
    stanceGroups: [{ stances: [...all], skill: 1 }],
  }),
  warrensMonsterProfileRuleSchema.parse({
    cardId: "monster_medium:warrens:p007",
    name: "Swine Wretch",
    life: 9,
    pages: [7, 8, 9],
    level: 1,
    dodge: 1,
    speed: 1,
    stanceSlots: 1,
    stanceGroups: [{ stances: [...all], skill: 1 }],
  }),
  warrensMonsterProfileRuleSchema.parse({
    cardId: "monster_medium:warrens:p010",
    name: "Swine Drummer",
    life: 10,
    pages: [10, 11, 12],
    level: 1,
    dodge: 0,
    speed: 2,
    stanceSlots: 2,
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
  warrensMonsterProfileRuleSchema.parse({
    cardId: "monster_medium:warrens:p013",
    name: "Carrion Eater",
    life: 6,
    pages: [13, 14, 15],
    level: 1,
    dodge: 0,
    speed: 1,
    stanceSlots: 1,
    stanceGroups: [{ stances: [...all], skill: 1 }],
  }),
  warrensMonsterProfileRuleSchema.parse({
    cardId: "monster_medium:warrens:p018",
    name: "Swine Skiver",
    life: 33,
    pages: [18, 19],
    level: 3,
    dodge: 3,
    speed: 3,
    stanceSlots: 2,
    stanceGroups: [
      {
        stances: ["ranged", "support"],
        rollTable: [
          { min: 1, max: 4, skill: 1 },
          { min: 5, max: 10, skill: 2 },
        ],
      },
      {
        stances: ["aggressive"],
        rollTable: [
          { min: 1, max: 5, skill: 3 },
          { min: 6, max: 10, skill: 2 },
        ],
      },
      {
        stances: ["defensive"],
        rollTable: [
          { min: 1, max: 3, skill: 1 },
          { min: 4, max: 6, skill: 2 },
          { min: 7, max: 8, skill: 3 },
          { min: 9, max: 10, skill: 1 },
        ],
      },
    ],
  }),
  warrensMonsterProfileRuleSchema.parse({
    cardId: "monster_large:warrens:p001",
    name: "Swinetaur",
    life: 40,
    pages: [1],
    level: 2,
    dodge: 1,
    speed: 2,
    stanceSlots: 2,
    stanceGroups: [
      {
        stances: ["ranged", "support"],
        rollTable: [
          { min: 1, max: 5, skill: 1 },
          { min: 6, max: 10, skill: 2 },
        ],
      },
      {
        stances: [...melee],
        rollTable: [
          { min: 1, max: 5, skill: 3 },
          { min: 6, max: 10, skill: 1 },
        ],
      },
    ],
  }),
  warrensMonsterProfileRuleSchema.parse({
    cardId: "monster_large:warrens:p008",
    name: "Large Carrion Eater",
    life: 33,
    pages: [8],
    level: 2,
    dodge: 1,
    speed: 2,
    stanceSlots: 2,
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
