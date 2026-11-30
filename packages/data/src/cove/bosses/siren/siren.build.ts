import type { CoveSirenContent, CoveSirenHigherContent } from "./siren";

const pendingRuleDetails = [
  "Song of Desire 魅惑与回合首动强制位移仍 hold（R38–R39）",
  "Luring Tunes 村庄建筑抽签与 Songs in the Dark 侦察／探索被动运行时尚未接满",
] as const;

const sirenSelection = [
  { min: 1, max: 5, slot: 1 as const },
  { min: 6, max: 10, slot: 2 as const },
] as const;

function sirenBossSkills(level: 1 | 2 | 3): CoveSirenContent["faces"][0]["skills"] {
  const stats =
    level === 1
      ? [
          [9, 4, 0, 2, 1],
          [9, 2, 0, 2, 1],
        ]
      : level === 2
        ? [
            [10, 6, 0, 2, 1],
            [10, 4, 0, 2, 1],
          ]
        : [
            [11, 9, 0, 2, 1],
            [11, 6, 0, 2, 1],
          ];
  return [
    {
      slot: 1,
      name: "Pressure Crash",
      target: "crowded",
      range: 1,
      maxTargets: 4,
      crit: stats[0]![2]!,
      critDamage: stats[0]![3]!,
      accuracy: stats[0]![0]!,
      damage: stats[0]![1]!,
      effects: [{ kind: "stress" as const, amount: stats[0]![4]! }, { kind: "summon" as const }],
    },
    {
      slot: 2,
      name: "Devour",
      target: "crowded",
      range: 1,
      maxTargets: 4,
      crit: stats[1]![2]!,
      critDamage: stats[1]![3]!,
      accuracy: stats[1]![0]!,
      damage: stats[1]![1]!,
      effects: [{ kind: "stun" as const, duration: 3 }, { kind: "summon" as const }],
    },
  ];
}

function minimalSummonSkills(name: string): CoveSirenContent["faces"][1]["skills"] {
  return [
    {
      slot: 1,
      name,
      target: "closest",
      range: 0,
      maxTargets: 1,
      crit: 0,
      critDamage: 5,
      accuracy: 8,
      damage: 7,
      effects: [{ kind: "stress", amount: 1 }],
    },
  ];
}

function sirenIBossFace(): CoveSirenContent["faces"][0] {
  return {
    role: "siren",
    rawId: "monster_large:cove:p006",
    face: "front",
    name: "Siren",
    level: 1,
    types: ["eldritch", "large"],
    stanceSlots: 2,
    life: 62,
    speed: 1,
    dodge: 2,
    resistances: ["debuff"],
    immunities: ["stun", "shuffle"],
    selection: [...sirenSelection],
    skills: sirenBossSkills(1),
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
    faces: [
      sirenIBossFace(),
      {
        role: "devourSummon",
        rawId: "monster_medium:cove:p007",
        face: "front",
        name: "Pelagic Grouper",
        level: 1,
        types: ["eldritch"],
        stanceSlots: 1,
        life: 9,
        speed: 1,
        dodge: 7,
        resistances: ["stun"],
        immunities: [],
        selection: [
          { min: 1, max: 5, slot: 1 },
          { min: 6, max: 10, slot: 2 },
        ],
        skills: minimalSummonSkills("Seaward Slash"),
      },
      {
        role: "pressureCrashSummon",
        rawId: "monster_medium:cove:p013",
        face: "front",
        name: "Sea Maggot",
        level: 1,
        types: ["eldritch", "beast"],
        stanceSlots: 1,
        life: 4,
        speed: 3,
        dodge: 0,
        resistances: ["stun"],
        immunities: [],
        selection: [{ min: 1, max: 10, slot: 1 }],
        skills: minimalSummonSkills("Feed"),
      },
    ],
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
  const higherFaces = [
    {
      level: 2 as const,
      boss: {
        life: 118,
        dodge: 2,
        rawId: "monster_large:cove:p007" as const,
        devourSummon: {
          rawId: "monster_medium:cove:p004" as const,
          name: "Drowned Thrall",
          life: 10,
          speed: 1,
          dodge: 10,
        },
        pressureSummon: {
          rawId: "monster_medium:cove:p016" as const,
          name: "Pelagic Guardian",
          life: 16,
          speed: 1,
          dodge: 12,
        },
        descriptionCardId: "boss_ability:cove:p008" as const,
        combatCardId: "boss_ability:cove:p011" as const,
        dungeon: {
          name: "Songs in the Dark II",
          mode: "explorationBlankReroll" as const,
        },
        hamlet: { prepDaysAffected: 1, randomHeroOnly: false },
      },
    },
    {
      level: 3 as const,
      boss: {
        life: 158,
        dodge: 2,
        rawId: "monster_large:cove:p008" as const,
        devourSummon: {
          rawId: "monster_medium:cove:p001" as const,
          name: "Pelagic Shaman",
          life: 8,
          speed: 2,
          dodge: 8,
        },
        pressureSummon: {
          rawId: "monster_medium:cove:p020" as const,
          name: "Squiffy Ghast",
          life: 33,
          speed: 2,
          dodge: 15,
        },
        descriptionCardId: "boss_ability:cove:p009" as const,
        combatCardId: "boss_ability:cove:p012" as const,
        dungeon: {
          name: "Songs in the Dark III",
          mode: "scoutTorchDrop" as const,
          torchDrop: 2 as const,
        },
        hamlet: { prepDaysAffected: 2, randomHeroOnly: false },
      },
    },
  ] as const;

  return {
    schema: "ddbg-cove-siren-higher-v1",
    combatReady: true,
    sources: buildCoveSirenIContent().sources,
    roomId: "room:cove:10",
    pelagicSummonStance: "support",
    cards: higherFaces.map(({ level, boss }) => ({
      level,
      faces: [
        {
          role: "siren" as const,
          rawId: boss.rawId,
          face: "front" as const,
          name: "Siren" as const,
          level,
          types: ["eldritch", "large"] as const,
          stanceSlots: 2 as const,
          life: boss.life,
          speed: 1,
          dodge: boss.dodge,
          resistances: ["debuff"] as const,
          immunities: ["stun", "shuffle"] as const,
          selection: [...sirenSelection],
          skills: sirenBossSkills(level),
        },
        {
          role: "devourSummon" as const,
          rawId: boss.devourSummon.rawId,
          face: "front" as const,
          name: boss.devourSummon.name,
          level,
          types: ["eldritch"] as const,
          stanceSlots: 1 as const,
          life: boss.devourSummon.life,
          speed: boss.devourSummon.speed,
          dodge: boss.devourSummon.dodge,
          resistances: ["stun"] as const,
          immunities: [] as const,
          selection: [{ min: 1, max: 10, slot: 1 }],
          skills: minimalSummonSkills(boss.devourSummon.name),
        },
        {
          role: "pressureCrashSummon" as const,
          rawId: boss.pressureSummon.rawId,
          face: "front" as const,
          name: boss.pressureSummon.name,
          level,
          types: ["eldritch"] as const,
          stanceSlots: 1 as const,
          life: boss.pressureSummon.life,
          speed: boss.pressureSummon.speed,
          dodge: boss.pressureSummon.dodge,
          resistances: ["stun"] as const,
          immunities: [] as const,
          selection: [{ min: 1, max: 10, slot: 1 }],
          skills: minimalSummonSkills(boss.pressureSummon.name),
        },
      ],
      abilities: {
        descriptionCardId: boss.descriptionCardId,
        combatCardId: boss.combatCardId,
        actionsPerRound: 2,
        devourSkillSlot: 2,
        pressureCrashSkillSlot: 1,
        devourSummonCardId: boss.devourSummon.rawId,
        pressureCrashSummonCardId: boss.pressureSummon.rawId,
        threats: {
          dungeon: boss.dungeon,
          hamlet: {
            name: `Luring Tunes ${level === 2 ? "II" : "III"}`,
            mode: "luringTunes",
            prepDaysAffected: boss.hamlet.prepDaysAffected,
            randomHeroOnly: boss.hamlet.randomHeroOnly,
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
