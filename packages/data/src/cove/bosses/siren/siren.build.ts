import type { CoveSirenContent, CoveSirenHigherContent } from "./siren";

const pendingRuleDetails = [
  "Song of Desire 魅惑与回合首动强制位移仍 hold（R38–R39）",
  "Luring Tunes 村庄建筑抽签与 Songs in the Dark 侦察／探索被动运行时尚未接满",
  "Sea Maggot · Brine 2t 绿溅图标语义待确认（构建暂按 blight 2×2t）",
  "Drowned Thrall · The Revenge 结算后「10」生命效果待确认",
  "Pelagic Guardian · Octosestus 2t 副效与 Barnacle Barrier 护盾语义待确认",
  "Pelagic Shaman · Call of the Deep 治疗 9 / 技能 3 选招骰表待确认",
  "Squiffy Ghast · Maddening Shanty 2t 副效与 Offkilter Jig 红卡效果待确认",
  "Siren 大型卡 FRONT 无独立 dodge 数字，构建未录入 dodge",
] as const;

const sirenSelection = [
  { min: 1, max: 5, slot: 1 as const },
  { min: 6, max: 10, slot: 2 as const },
] as const;

function sirenBossFace(level: 1 | 2 | 3): CoveSirenContent["faces"][0] {
  const rawId =
    level === 1
      ? "monster_large:cove:p006"
      : level === 2
        ? "monster_large:cove:p007"
        : "monster_large:cove:p008";
  const life = level === 1 ? 62 : level === 2 ? 118 : 158;
  const pressure =
    level === 1
      ? { acc: 9, damage: 2, crit: 0, critDamage: 4 }
      : level === 2
        ? { acc: 10, damage: 4, crit: 0, critDamage: 6 }
        : { acc: 11, damage: 6, crit: 0, critDamage: 9 };
  const devour =
    level === 1
      ? { acc: 9, damage: 1, crit: 0, critDamage: 2 }
      : level === 2
        ? { acc: 10, damage: 1, crit: 0, critDamage: 2 }
        : { acc: 11, damage: 1, crit: 0, critDamage: 2 };
  return {
    role: "siren",
    rawId,
    face: "front",
    name: "Siren",
    level,
    types: ["eldritch", "large"],
    stanceSlots: 2,
    life,
    speed: level,
    resistances: ["bleed"],
    immunities: ["stun"],
    selection: [...sirenSelection],
    skills: [
      {
        slot: 1,
        name: "Pressure Crash",
        target: "crowded",
        range: 2,
        maxTargets: 4,
        crit: pressure.crit,
        critDamage: pressure.critDamage,
        accuracy: pressure.acc,
        damage: pressure.damage,
        effects: [{ kind: "stress", amount: 1 }, { kind: "summon" }],
      },
      {
        slot: 2,
        name: "Devour",
        target: "crowded",
        range: 1,
        maxTargets: 4,
        crit: devour.crit,
        critDamage: devour.critDamage,
        accuracy: devour.acc,
        damage: devour.damage,
        effects: [{ kind: "stun", duration: 3 }, { kind: "summon" }],
      },
    ],
  };
}

function pelagicGrouperFace(): CoveSirenContent["faces"][1] {
  return {
    role: "devourSummon",
    rawId: "monster_medium:cove:p007",
    face: "front",
    name: "Pelagic Grouper",
    level: 1,
    types: ["eldritch"],
    stanceSlots: 1,
    life: 9,
    speed: 1,
    resistances: ["bleed"],
    immunities: [],
    selection: [
      { min: 1, max: 5, slot: 1 },
      { min: 6, max: 10, slot: 2 },
    ],
    skills: [
      {
        slot: 1,
        name: "Seaward Slash",
        target: "closest",
        range: 0,
        maxTargets: 1,
        crit: 0,
        critDamage: 11,
        accuracy: 8,
        damage: 7,
        effects: [],
      },
      {
        slot: 2,
        name: "Spearfishing",
        target: "furthest",
        range: 2,
        maxTargets: 1,
        crit: 1,
        critDamage: 8,
        accuracy: 8,
        damage: 5,
        effects: [],
      },
    ],
  };
}

function seaMaggotFace(): CoveSirenContent["faces"][2] {
  return {
    role: "pressureCrashSummon",
    rawId: "monster_medium:cove:p013",
    face: "front",
    name: "Sea Maggot",
    level: 1,
    types: ["eldritch", "beast"],
    stanceSlots: 1,
    life: 4,
    speed: 0,
    resistances: ["stun"],
    immunities: [],
    selection: [{ min: 1, max: 10, slot: 1 }],
    skills: [
      {
        slot: 1,
        name: "Brine",
        target: "closest",
        range: 1,
        maxTargets: 1,
        crit: 0,
        critDamage: 5,
        accuracy: 7,
        damage: 3,
        effects: [{ kind: "blight", amount: 2, duration: 2 }],
      },
    ],
  };
}

function drownedThrallFace(): CoveSirenContent["faces"][1] {
  return {
    role: "devourSummon",
    rawId: "monster_medium:cove:p004",
    face: "front",
    name: "Drowned Thrall",
    level: 1,
    types: ["eldritch", "unholy"],
    stanceSlots: 1,
    life: 10,
    speed: 0,
    resistances: ["stun"],
    immunities: [],
    selection: [
      { min: 1, max: 9, slot: 1 },
      { min: 10, max: 10, slot: 2 },
    ],
    skills: [
      {
        slot: 1,
        name: "Gargling Grab",
        target: "closest",
        range: 0,
        maxTargets: 1,
        crit: 0,
        critDamage: 10,
        accuracy: 7,
        damage: 7,
        effects: [{ kind: "stress", amount: 1 }],
      },
      {
        slot: 2,
        name: "The Revenge",
        target: "crowded",
        range: 1,
        maxTargets: 4,
        crit: 1,
        critDamage: 14,
        accuracy: 20,
        damage: 9,
        effects: [
          { kind: "selfPull", distance: 1 },
          { kind: "stress", amount: 1 },
        ],
      },
    ],
  };
}

function pelagicGuardianFace(): CoveSirenContent["faces"][2] {
  return {
    role: "pressureCrashSummon",
    rawId: "monster_medium:cove:p016",
    face: "front",
    name: "Pelagic Guardian",
    level: 1,
    types: ["eldritch"],
    stanceSlots: 1,
    life: 16,
    speed: 0,
    resistances: ["bleed", "shuffle"],
    immunities: [],
    selection: [
      { min: 1, max: 8, slot: 1 },
      { min: 9, max: 10, slot: 2 },
    ],
    skills: [
      {
        slot: 1,
        name: "Octosestus",
        target: "closest",
        range: 1,
        maxTargets: 1,
        crit: 1,
        critDamage: 7,
        accuracy: 8,
        damage: 4,
        effects: [{ kind: "bleed", amount: 2, duration: 2 }],
      },
      {
        slot: 2,
        name: "Barnacle Barrier",
        target: "self",
        range: 0,
        maxTargets: 1,
        crit: 0,
        critDamage: 0,
        accuracy: 0,
        damage: 0,
        effects: [
          { kind: "buff", duration: 1, scope: "self" },
          { kind: "buff", duration: 2, scope: "self" },
        ],
      },
    ],
  };
}

function pelagicShamanFace(): CoveSirenContent["faces"][1] {
  return {
    role: "devourSummon",
    rawId: "monster_medium:cove:p001",
    face: "front",
    name: "Pelagic Shaman",
    level: 1,
    types: ["eldritch"],
    stanceSlots: 1,
    life: 8,
    speed: 1,
    resistances: ["bleed"],
    immunities: [],
    selection: [
      { min: 1, max: 5, slot: 1 },
      { min: 6, max: 10, slot: 2 },
    ],
    skills: [
      {
        slot: 1,
        name: "Stress Wave",
        target: "crowded",
        range: 2,
        maxTargets: 4,
        crit: 0,
        critDamage: 2,
        accuracy: 9,
        damage: 1,
        effects: [
          { kind: "selfPush", distance: 1 },
          { kind: "stress", amount: 1 },
        ],
      },
      {
        slot: 2,
        name: "Call of the Deep",
        target: "mostWoundedMonster",
        range: 1,
        maxTargets: 1,
        crit: 0,
        critDamage: 0,
        accuracy: 0,
        damage: 0,
        effects: [
          { kind: "heal", amount: 9, scope: "target" },
          { kind: "buff", duration: 2, scope: "self" },
        ],
      },
      {
        slot: 3,
        name: "Ceremonial Cut",
        target: "closest",
        range: 0,
        maxTargets: 1,
        crit: 1,
        critDamage: 6,
        accuracy: 7,
        damage: 3,
        effects: [],
      },
    ],
  };
}

function squiffyGhastFace(): CoveSirenContent["faces"][2] {
  return {
    role: "pressureCrashSummon",
    rawId: "monster_medium:cove:p020",
    face: "front",
    name: "Squiffy Ghast",
    level: 3,
    types: ["unholy"],
    stanceSlots: 1,
    life: 33,
    speed: 4,
    resistances: ["bleed"],
    immunities: ["stun"],
    selection: [
      { min: 1, max: 3, slot: 1 },
      { min: 4, max: 10, slot: 2 },
    ],
    skills: [
      {
        slot: 1,
        name: "Maddening Shanty",
        target: "furthest",
        range: 2,
        maxTargets: 1,
        crit: 0,
        critDamage: 4,
        accuracy: 9,
        damage: 2,
        effects: [
          { kind: "selfPull", distance: 2 },
          { kind: "stress", amount: 2 },
        ],
      },
      {
        slot: 2,
        name: "Offkilter Jig",
        target: "crowded",
        range: 2,
        maxTargets: 4,
        crit: 0,
        critDamage: 1,
        accuracy: 9,
        damage: 0,
        effects: [
          { kind: "selfPush", distance: 2 },
          { kind: "stress", amount: 1 },
        ],
      },
    ],
  };
}

export function buildCoveSirenIContent(): CoveSirenContent {
  return {
    schema: "ddbg-cove-siren-i-v1",
    combatReady: true,
    sources: {
      combatLargeFront:
        "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_05_EN_COVE/DD_EN_COVE_CARDS_140x140_monster_large_FRONT.pdf",
      combatMediumFront:
        "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_05_EN_COVE/DD_EN_COVE_CARDS_70_120_monsters_medium_FRONT.pdf",
      abilityFront:
        "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_05_EN_COVE/DD_EN_COVE_CARDS_70_120_Boss_Abilities_FRONT.pdf",
      abilityBack:
        "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_05_EN_COVE/DD_EN_COVE_CARDS_70_120_Boss_Abilities_BACK.pdf",
    },
    roomId: "room:cove:10",
    faces: [sirenBossFace(1), pelagicGrouperFace(), seaMaggotFace()],
    abilities: {
      descriptionCardId: "boss_ability:cove:p007",
      combatCardId: "boss_ability:cove:p010",
      actionsPerRound: 2,
      devourSkillSlot: 2,
      pressureCrashSkillSlot: 1,
      devourSummonCardId: "monster_medium:cove:p007",
      pressureCrashSummonCardId: "monster_medium:cove:p013",
      threats: {
        dungeon: { name: "Songs in the Dark I", mode: "scoutTorchDrop", torchDrop: 1 },
        hamlet: {
          name: "Luring Tunes I",
          mode: "luringTunes",
          prepDaysAffected: 1,
          randomHeroOnly: true,
        },
      },
    },
    pelagicSummonStance: "support",
    pendingRuleDetails: [...pendingRuleDetails],
    setup: {
      monsterInitiativeCards: 2,
      heroInitiativeCards: 4,
    },
  };
}

export function buildCoveSirenHigherContent(): CoveSirenHigherContent {
  const tiers: {
    level: 2 | 3;
    descriptionCardId: string;
    combatCardId: string;
    devourSummonCardId: string;
    pressureCrashSummonCardId: string;
    dungeon:
      | { name: string; mode: "explorationBlankReroll" }
      | { name: string; mode: "scoutTorchDrop"; torchDrop: number };
    hamlet: { prepDaysAffected: number; randomHeroOnly: boolean };
  }[] = [
    {
      level: 2,
      descriptionCardId: "boss_ability:cove:p008",
      combatCardId: "boss_ability:cove:p011",
      devourSummonCardId: "monster_medium:cove:p004",
      pressureCrashSummonCardId: "monster_medium:cove:p016",
      dungeon: { name: "Songs in the Dark II", mode: "explorationBlankReroll" },
      hamlet: { prepDaysAffected: 1, randomHeroOnly: false },
    },
    {
      level: 3,
      descriptionCardId: "boss_ability:cove:p009",
      combatCardId: "boss_ability:cove:p012",
      devourSummonCardId: "monster_medium:cove:p001",
      pressureCrashSummonCardId: "monster_medium:cove:p020",
      dungeon: { name: "Songs in the Dark III", mode: "scoutTorchDrop", torchDrop: 2 },
      hamlet: { prepDaysAffected: 2, randomHeroOnly: false },
    },
  ];

  return {
    schema: "ddbg-cove-siren-higher-v1",
    combatReady: true,
    sources: buildCoveSirenIContent().sources,
    roomId: "room:cove:10",
    pelagicSummonStance: "support",
    cards: tiers.map((tier) => ({
      level: tier.level,
      faces:
        tier.level === 2
          ? ([sirenBossFace(2), drownedThrallFace(), pelagicGuardianFace()] as const)
          : ([sirenBossFace(3), pelagicShamanFace(), squiffyGhastFace()] as const),
      abilities: {
        descriptionCardId: tier.descriptionCardId,
        combatCardId: tier.combatCardId,
        actionsPerRound: 2,
        devourSkillSlot: 2,
        pressureCrashSkillSlot: 1,
        devourSummonCardId: tier.devourSummonCardId,
        pressureCrashSummonCardId: tier.pressureCrashSummonCardId,
        threats: {
          dungeon: tier.dungeon,
          hamlet: {
            name: `Luring Tunes ${tier.level === 2 ? "II" : "III"}`,
            mode: "luringTunes",
            prepDaysAffected: tier.hamlet.prepDaysAffected,
            randomHeroOnly: tier.hamlet.randomHeroOnly,
          },
        },
      },
    })),
    pendingRuleDetails: [...pendingRuleDetails],
    setup: {
      monsterInitiativeCards: 2,
      heroInitiativeCards: 4,
    },
  };
}
