import { printSourceIcon } from "../../shared/print-icons";
import { COVE_MONSTER_STANCES } from "./monster-rulings";
import { coveMonsterProfileSchema } from "../../shared/monsters/cove-compatibility";

const roll15 = [
  { min: 1, max: 5, skill: 1 },
  { min: 6, max: 10, skill: 2 },
] as const;

const roll19 = [
  { min: 1, max: 9, skill: 1 },
  { min: 10, max: 10, skill: 2 },
] as const;

const rollGuardian = [
  { min: 1, max: 8, skill: 1 },
  { min: 9, max: 10, skill: 2 },
] as const;

const rollSquiffy = [
  { min: 1, max: 3, skill: 1 },
  { min: 4, max: 10, skill: 2 },
] as const;

const ucaStanceGroups = [
  { stances: ["aggressive", "defensive"] as const, rollTable: roll15 },
  { stances: ["ranged", "support"] as const, skill: 1 },
];

const profiles = [
  {
    cardId: "monster_medium:cove:p001",
    name: "Pelagic Shaman",
    life: 8,
    pages: [1, 2, 3],
    level: 1 as const,
    dodge: 1,
    speed: 3,
    stanceSlots: 1 as const,
    stanceGroups: [
      { stances: ["aggressive" as const], skill: 3 as const },
      { stances: ["defensive", "ranged", "support"] as const, rollTable: roll15 },
    ],
    resistanceIcons: [
      printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p001:front:11"),
    ],
    immunityIcons: [],
    resistances: ["bleed"] as const,
    immunities: [] as const,
  },
  {
    cardId: "monster_medium:cove:p004",
    name: "Drowned Thrall",
    life: 10,
    pages: [4, 5, 6],
    level: 1 as const,
    dodge: 0,
    speed: 1,
    stanceSlots: 1 as const,
    stanceGroups: [{ stances: [...COVE_MONSTER_STANCES], rollTable: roll19 }],
    resistanceIcons: [
      printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p004:front:9"),
    ],
    immunityIcons: [],
    resistances: ["stun"] as const,
    immunities: [] as const,
  },
  {
    cardId: "monster_medium:cove:p007",
    name: "Pelagic Grouper",
    life: 9,
    pages: [7, 8, 9],
    level: 1 as const,
    dodge: 1,
    speed: 2,
    stanceSlots: 1 as const,
    stanceGroups: [
      { stances: ["aggressive", "defensive"] as const, skill: 1 },
      { stances: ["ranged", "support"] as const, skill: 2 },
    ],
    resistanceIcons: [
      printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p007:front:10"),
    ],
    immunityIcons: [],
    resistances: ["bleed"] as const,
    immunities: [] as const,
  },
  {
    cardId: "monster_medium:cove:p010",
    name: "Deep Stinger",
    life: 7,
    pages: [10, 11, 12],
    level: 1 as const,
    dodge: 1,
    speed: 2,
    stanceSlots: 1 as const,
    stanceGroups: [{ stances: [...COVE_MONSTER_STANCES], rollTable: roll15 }],
    resistanceIcons: [
      printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p010:front:11"),
      printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p010:front:10"),
    ],
    immunityIcons: [],
    resistances: ["stun", "bleed"] as const,
    immunities: [] as const,
  },
  {
    cardId: "monster_medium:cove:p013",
    name: "Sea Maggot",
    life: 4,
    pages: [13, 14, 15],
    level: 1 as const,
    dodge: 0,
    speed: 1,
    stanceSlots: 1 as const,
    stanceGroups: [{ stances: [...COVE_MONSTER_STANCES], skill: 1 }],
    resistanceIcons: [
      printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p013:front:10"),
    ],
    immunityIcons: [],
    resistances: ["stun"] as const,
    immunities: [] as const,
    innateProtection: true,
  },
  {
    cardId: "monster_medium:cove:p016",
    name: "Pelagic Guardian",
    life: 16,
    pages: [16, 17],
    level: 1 as const,
    dodge: 0,
    speed: 1,
    stanceSlots: 1 as const,
    stanceGroups: [{ stances: [...COVE_MONSTER_STANCES], rollTable: rollGuardian }],
    resistanceIcons: [
      printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p016:front:10"),
      printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p016:front:11"),
    ],
    immunityIcons: [],
    resistances: ["bleed"] as const,
    immunities: [] as const,
    shuffleResist: true,
    innateProtection: true,
  },
  {
    cardId: "monster_medium:cove:p020",
    name: "Squiffy Ghast",
    life: 33,
    pages: [20, 21, 22],
    level: 3 as const,
    dodge: 4,
    speed: 3,
    stanceSlots: 1 as const,
    stanceGroups: [
      { stances: ["aggressive", "defensive"] as const, rollTable: rollSquiffy },
      { stances: ["ranged", "support"] as const, skill: 1 as const },
    ],
    resistanceIcons: [
      printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p020:front:11"),
    ],
    immunityIcons: [
      printSourceIcon("extension/cove/raw/monster_medium.json:monster_medium:cove:p020:front:12"),
    ],
    resistances: ["bleed"] as const,
    immunities: ["stun"] as const,
  },
  {
    cardId: "monster_large:cove:p001",
    name: "Uca Major",
    life: 39,
    pages: [1],
    level: 2 as const,
    dodge: 1,
    speed: 1,
    stanceSlots: 2 as const,
    stanceGroups: ucaStanceGroups,
    resistanceIcons: [
      printSourceIcon("extension/cove/raw/monster_large.json:monster_large:cove:p001:front:8"),
      printSourceIcon("extension/cove/raw/monster_large.json:monster_large:cove:p001:front:9"),
      printSourceIcon("extension/cove/raw/monster_large.json:monster_large:cove:p001:front:7"),
    ],
    immunityIcons: [],
    resistances: ["stun", "bleed"] as const,
    immunities: [] as const,
    shuffleResist: true,
    innateProtection: true,
  },
  {
    cardId: "monster_large:cove:p002",
    name: "Uca Major",
    life: 39,
    pages: [2],
    level: 2 as const,
    dodge: 1,
    speed: 1,
    stanceSlots: 2 as const,
    stanceGroups: ucaStanceGroups,
    resistanceIcons: [
      printSourceIcon("extension/cove/raw/monster_large.json:monster_large:cove:p002:front:8"),
      printSourceIcon("extension/cove/raw/monster_large.json:monster_large:cove:p002:front:9"),
      printSourceIcon("extension/cove/raw/monster_large.json:monster_large:cove:p002:front:7"),
    ],
    immunityIcons: [],
    resistances: ["stun", "bleed"] as const,
    immunities: [] as const,
    shuffleResist: true,
    innateProtection: true,
  },
];

export const COVE_MONSTER_PROFILES = profiles.map((profile) =>
  coveMonsterProfileSchema.parse({ ...profile, ruling: "R-COVE-232" }),
);
