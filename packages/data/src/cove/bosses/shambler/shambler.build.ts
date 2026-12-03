import type { CoveShamblerContent } from "./shambler";
import type { CoveShamblerHigherContent } from "./shambler-higher";

const pendingRuleDetails = [
  "Shambler's Altar：战斗内已接 room_tile:cove:11 已签 C/I 绿区；地城房间阶段站位与探索行动花费待确认（room:cove:11 FRONT p11）",
] as const;

const shamblerSelection = [
  { min: 1, max: 4, slot: 1 },
  { min: 5, max: 8, slot: 2 },
  { min: 9, max: 10, slot: 3 },
] as const;

const shamblerResistances = ["blight", "bleed", "debuff"] as const;
const shamblerImmunities = ["stun", "shuffle"] as const;
const tentacleResistances = ["stun"] as const;

function shamblerISkills(): CoveShamblerContent["faces"][0]["skills"] {
  return [
    {
      slot: 1,
      name: "Obdurous Advancement",
      target: "crowded",
      range: 1,
      maxTargets: 4,
      crit: 0,
      critDamage: 2,
      accuracy: 9,
      damage: 1,
      effects: [
        { kind: "selfPull", distance: 1 },
        { kind: "bleed", amount: 2, duration: 3 },
        { kind: "summon" },
      ],
    },
    {
      slot: 2,
      name: "Undulating Withdrawal",
      target: "crowded",
      range: 1,
      maxTargets: 4,
      crit: 0,
      critDamage: 2,
      accuracy: 9,
      damage: 1,
      effects: [
        { kind: "selfPush", distance: 1 },
        { kind: "blight", amount: 2, duration: 3 },
        { kind: "summon" },
      ],
    },
    {
      slot: 3,
      name: "Stentorious Lament",
      target: "crowded",
      range: 1,
      maxTargets: 4,
      crit: 0,
      critDamage: 2,
      accuracy: 9,
      damage: 1,
      effects: [
        { kind: "stun", duration: 1 },
        { kind: "stress", amount: 1 },
        { kind: "light", delta: -1 },
      ],
    },
  ];
}

function tentacleISkill(): CoveShamblerContent["faces"][1]["skills"] {
  return [
    {
      slot: 1,
      name: "Clapperclaw",
      target: "mostStressed",
      range: 0,
      maxTargets: 1,
      crit: 0,
      critDamage: 5,
      accuracy: 9,
      damage: 3,
      effects: [
        { kind: "stress", amount: 1 },
        { kind: "buff", duration: 2, scope: "self" },
      ],
    },
  ];
}

export function buildCoveShamblerIContent(): CoveShamblerContent {
  return {
    schema: "ddbg-cove-shambler-i-v1",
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
    roomId: "room:cove:11",
    faces: [
      {
        role: "shambler",
        rawId: "monster_large:cove:p003",
        face: "front",
        name: "Shambler",
        level: 1,
        types: ["eldritch", "large"],
        stanceSlots: 2,
        life: 60,
        speed: 1,
        dodge: 0,
        resistances: [...shamblerResistances],
        immunities: [...shamblerImmunities],
        selection: [...shamblerSelection],
        skills: shamblerISkills(),
      },
      {
        role: "tentacle",
        rawId: "monster_medium:cove:p023",
        face: "front",
        name: "Shambler Tentacle",
        level: 1,
        types: ["eldritch", "small"],
        stanceSlots: 1,
        life: 6,
        speed: 3,
        dodge: 2,
        resistances: [...tentacleResistances],
        immunities: [],
        selection: [{ min: 1, max: 10, slot: 1 }],
        skills: tentacleISkill(),
      },
    ],
    abilities: {
      descriptionCardId: "boss_ability:cove:p001",
      combatCardId: "boss_ability:cove:p004",
      actionsPerRound: 1,
      absoluteDarknessBattleLight: 0,
      battleStartTentacleCap: 2,
      threats: {
        dungeon: { name: "Thick Darkness", lightDropOnDungeonEntry: 1 },
        hamlet: { name: "Unfortunate Events", hamletEventDrawCount: 2 },
      },
    },
    altar: {
      triggerTileSections: ["C", "I"],
      actionCost: 1,
      lightGain: 1,
    },
    pendingRuleDetails: [...pendingRuleDetails],
    setup: {
      monsterInitiativeCards: 1,
      heroInitiativeCards: 4,
      shamblerOpeningStances: ["aggressive", "defensive"],
      tentacleOpeningStances: ["ranged", "support"],
    },
  };
}

function shamblerHigherBossSkills(
  level: 2 | 3,
): CoveShamblerHigherContent["cards"][0]["faces"][0]["skills"] {
  const stat =
    level === 2
      ? [
          [0, 3, 10, 2, 3],
          [0, 3, 10, 2],
          [0, 5, 10, 3],
        ]
      : [
          [0, 4, 11, 2, 4],
          [0, 6, 11, 4],
          [0, 6, 11, 4],
        ];
  return [
    {
      slot: 1,
      name: "Obdurous Advancement",
      target: "crowded",
      range: 1,
      maxTargets: 4,
      crit: stat[0]![0]!,
      critDamage: stat[0]![1]!,
      accuracy: stat[0]![2]!,
      damage: stat[0]![3]!,
      effects: [
        { kind: "selfPull", distance: 1 },
        { kind: "bleed", amount: stat[0]![4]!, duration: 3 },
        { kind: "summon" },
      ],
    },
    {
      slot: 2,
      name: "Undulating Withdrawal",
      target: "crowded",
      range: 1,
      maxTargets: 4,
      crit: stat[1]![0]!,
      critDamage: stat[1]![1]!,
      accuracy: stat[1]![2]!,
      damage: stat[1]![3]!,
      effects: [
        { kind: "selfPush", distance: 1 },
        { kind: "blight", amount: level === 2 ? 3 : 4, duration: 3 },
        { kind: "summon" },
      ],
    },
    {
      slot: 3,
      name: "Stentorious Lament",
      target: "crowded",
      range: 1,
      maxTargets: 4,
      crit: stat[2]![0]!,
      critDamage: stat[2]![1]!,
      accuracy: stat[2]![2]!,
      damage: stat[2]![3]!,
      effects: [
        { kind: "stun", duration: 1 },
        { kind: "stress", amount: 1 },
        { kind: "light", delta: -1 },
      ],
    },
  ];
}

function tentacleHigherSkill(
  level: 2 | 3,
): CoveShamblerHigherContent["cards"][0]["faces"][1]["skills"] {
  const row =
    level === 2
      ? { life: 9, dodge: 3, crit: 1, critDamage: 6, acc: 10, dmg: 4 }
      : { life: 12, dodge: 4, crit: 1, critDamage: 9, acc: 11, dmg: 6 };
  return [
    {
      slot: 1,
      name: "Clapperclaw",
      target: "mostStressed",
      range: 0,
      maxTargets: 1,
      crit: row.crit,
      critDamage: row.critDamage,
      accuracy: row.acc,
      damage: row.dmg,
      effects: [
        { kind: "stress", amount: 1 },
        { kind: "buff", duration: 2, scope: "self" },
      ],
    },
  ];
}

export function buildCoveShamblerHigherContent(): CoveShamblerHigherContent {
  const sources = buildCoveShamblerIContent().sources;
  return {
    schema: "ddbg-cove-shambler-higher-v1",
    combatReady: true,
    sources,
    roomId: "room:cove:11",
    cards: ([2, 3] as const).map((level) => ({
      level,
      faces: [
        {
          role: "shambler" as const,
          rawId: level === 2 ? "monster_large:cove:p004" : "monster_large:cove:p005",
          face: "front" as const,
          name: "Shambler",
          level,
          types: ["eldritch", "large"],
          stanceSlots: 2,
          life: level === 2 ? 90 : 120,
          speed: 1,
          dodge: level === 2 ? 1 : 2,
          resistances: [...shamblerResistances],
          immunities: [...shamblerImmunities],
          selection: [...shamblerSelection],
          skills: shamblerHigherBossSkills(level),
        },
        {
          role: "tentacle" as const,
          rawId: level === 2 ? "monster_medium:cove:p025" : "monster_medium:cove:p027",
          face: "front" as const,
          name: "Shambler Tentacle",
          level,
          types: ["eldritch", "small"],
          stanceSlots: 1,
          life: level === 2 ? 9 : 12,
          speed: 3,
          dodge: level === 2 ? 3 : 4,
          resistances: [...tentacleResistances],
          immunities: [],
          selection: [{ min: 1, max: 10, slot: 1 }],
          skills: tentacleHigherSkill(level),
        },
      ],
      abilities: {
        descriptionCardId: level === 2 ? "boss_ability:cove:p002" : "boss_ability:cove:p003",
        combatCardId: level === 2 ? "boss_ability:cove:p005" : "boss_ability:cove:p006",
        actionsPerRound: 1,
        absoluteDarknessBattleLight: 0,
        battleStartTentacleCap: 2,
        threats:
          level === 2
            ? {
                dungeon: { name: "Thick Darkness", lightDropOnDungeonEntry: 2 },
                hamlet: { name: "Dreamlight", mode: "ignoreLowPrepDayEvents" },
              }
            : {
                dungeon: { name: "Thick Darkness", lightDropOnDungeonEntry: 3 },
                hamlet: {
                  name: "Dark Sun",
                  mode: "partyPreparationDaysDelta",
                  preparationDaysDelta: -1,
                  minimumPreparationDays: 1,
                },
              },
      },
    })),
    altar: buildCoveShamblerIContent().altar,
    pendingRuleDetails: [...pendingRuleDetails],
    setup: {
      monsterInitiativeCards: 1,
      heroInitiativeCards: 4,
      shamblerOpeningStances: ["aggressive", "defensive"],
      tentacleOpeningStances: ["ranged", "support"],
    },
  };
}
