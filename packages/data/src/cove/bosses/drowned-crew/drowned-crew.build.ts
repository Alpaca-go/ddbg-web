import type { CoveDrownedCrewContent } from "./drowned-crew";
import type { CoveDrownedCrewHigherContent } from "./drowned-crew-higher";

const pendingRuleDetails = [
  "All Hands On Deck 召唤落点 / 姿态语义待 #845 几何核实",
  "Merry / Haunted / Eldritch Shanties 与 Repay 系列威胁被动运行时 partial",
  "Mutiny 4t 副效图标、Anchorman Self 治疗图标语义已按 debuff / heal 录入，待印复核",
] as const;

const crewSelection = [
  { min: 1, max: 2, slot: 1 as const },
  { min: 3, max: 4, slot: 2 as const },
  { min: 5, max: 10, slot: 3 as const },
] as const;

type CrewLevel = 1 | 2 | 3;

const crewStats: Record<
  CrewLevel,
  { life: number; speed: number; rawId: CoveDrownedCrewContent["faces"][0]["rawId"] }
> = {
  1: { life: 66, speed: 0, rawId: "monster_large:cove:p009" },
  2: { life: 100, speed: 1, rawId: "monster_large:cove:p010" },
  3: { life: 139, speed: 2, rawId: "monster_large:cove:p011" },
};

const crewSkillRow = (
  level: CrewLevel,
): [
  [number, number, number, number],
  [number, number, number, number],
  [number, number, number, number, number, number],
] => {
  if (level === 1) {
    return [
      [0, 2, 9, 1],
      [0, 2, 9, 1],
      [1, 9, 9, 5, 2, 2],
    ];
  }
  if (level === 2) {
    return [
      [0, 3, 10, 2],
      [0, 3, 10, 2],
      [1, 12, 10, 7, 2, 3],
    ];
  }
  return [
    [0, 4, 11, 2],
    [0, 4, 11, 2],
    [1, 16, 11, 9, 3, 3],
  ];
};

function drownedCrewBossFace(level: CrewLevel): CoveDrownedCrewContent["faces"][0] {
  const stat = crewStats[level];
  const skills = crewSkillRow(level);
  const bleed = skills[2]!;
  return {
    role: "drownedCrew",
    rawId: stat.rawId,
    face: "front",
    name: "Drowned Crew",
    level,
    types: ["unholy", "large"],
    stanceSlots: 2,
    life: stat.life,
    speed: stat.speed,
    resistances: ["stun", "bleed"],
    immunities: ["shuffle"],
    selection: [...crewSelection],
    skills: [
      {
        slot: 1,
        name: "Mutiny",
        target: "furthest",
        range: 2,
        maxTargets: 1,
        crit: skills[0]![0],
        critDamage: skills[0]![1],
        accuracy: skills[0]![2],
        damage: skills[0]![3],
        effects: [{ kind: "debuff", duration: 4 }],
      },
      {
        slot: 2,
        name: "Drink with the Dead",
        target: "furthest",
        range: 2,
        maxTargets: 1,
        crit: skills[1]![0],
        critDamage: skills[1]![1],
        accuracy: skills[1]![2],
        damage: skills[1]![3],
        effects: [{ kind: "stress", amount: 2 }],
      },
      {
        slot: 3,
        name: "Boarding Clutch",
        target: "closest",
        range: 1,
        maxTargets: 1,
        crit: bleed[0],
        critDamage: bleed[1],
        accuracy: bleed[2],
        damage: bleed[3],
        effects: [{ kind: "bleed", amount: bleed[4], duration: bleed[5] }],
      },
    ],
  };
}

const anchormanStats: Record<
  CrewLevel,
  {
    life: number;
    speed: number;
    rawId: CoveDrownedCrewContent["faces"][1]["rawId"];
    row: [number, number, number, number];
    heal: number;
  }
> = {
  1: { life: 9, speed: 0, rawId: "monster_medium:cove:p029", row: [0, 5, 10, 3], heal: 9 },
  2: { life: 14, speed: 1, rawId: "monster_medium:cove:p030", row: [0, 8, 11, 5], heal: 14 },
  3: { life: 19, speed: 2, rawId: "monster_medium:cove:p031", row: [0, 12, 12, 7], heal: 19 },
};

function drownedAnchormanFace(level: CrewLevel): CoveDrownedCrewContent["faces"][1] {
  const stat = anchormanStats[level];
  return {
    role: "anchorman",
    rawId: stat.rawId,
    face: "front",
    name: "Drowned Anchorman",
    level,
    types: ["unholy", "small"],
    stanceSlots: 1,
    life: stat.life,
    speed: stat.speed,
    resistances: ["bleed"],
    immunities: ["shuffle"],
    selection: [{ min: 1, max: 10, slot: 1 }],
    skills: [
      {
        slot: 1,
        name: "Heave To!",
        target: "furthest",
        range: 3,
        maxTargets: 1,
        crit: stat.row[0],
        critDamage: stat.row[1],
        accuracy: stat.row[2],
        damage: stat.row[3],
        effects: [
          { kind: "heal", amount: stat.heal, scope: "self" },
          { kind: "stun", duration: 1 },
          { kind: "debuff", duration: 2 },
          { kind: "targetPull", distance: 3 },
        ],
      },
    ],
  };
}

const drownedAbilities = (level: CrewLevel): CoveDrownedCrewContent["abilities"] => {
  const description =
    level === 1
      ? "boss_ability:cove:p013"
      : level === 2
        ? "boss_ability:cove:p014"
        : "boss_ability:cove:p015";
  const combat =
    level === 1
      ? "boss_ability:cove:p016"
      : level === 2
        ? "boss_ability:cove:p017"
        : "boss_ability:cove:p018";
  const summon = anchormanStats[level].rawId;
  const threats =
    level === 1
      ? {
          dungeon: { name: "Merry Shanties", mode: "merryShanties" as const, buffTurns: 2 },
          hamlet: { name: "Repay", mode: "repayServices" as const, goldDelta: 1 as const },
        }
      : level === 2
        ? {
            dungeon: { name: "Haunted Shanties", mode: "hauntedShanties" as const, buffTurns: 3 },
            hamlet: { name: "Repay More", mode: "repayServices" as const, goldDelta: 2 as const },
          }
        : {
            dungeon: { name: "Eldritch Shanties", mode: "eldritchShanties" as const, buffTurns: 2 },
            hamlet: { name: "Repay All", mode: "repayServices" as const, goldDelta: 3 as const },
          };
  return {
    descriptionCardId: description,
    combatCardId: combat,
    actionsPerRound: 2,
    anchormanSummonCardId: summon,
    threats,
  };
};

export function buildCoveDrownedCrewIContent(): CoveDrownedCrewContent {
  return {
    schema: "ddbg-cove-drowned-crew-i-v1",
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
    roomId: "room:cove:12",
    faces: [drownedCrewBossFace(1), drownedAnchormanFace(1)],
    abilities: drownedAbilities(1),
    anchormanSummonStances: ["ranged", "support"],
    pendingRuleDetails: [...pendingRuleDetails],
    setup: {
      monsterInitiativeCards: 2,
      heroInitiativeCards: 4,
    },
  };
}

export function buildCoveDrownedCrewHigherContent(): CoveDrownedCrewHigherContent {
  return {
    schema: "ddbg-cove-drowned-crew-higher-v1",
    combatReady: true,
    sources: buildCoveDrownedCrewIContent().sources,
    roomId: "room:cove:12",
    anchormanSummonStances: ["ranged", "support"],
    cards: ([2, 3] as const).map((level) => ({
      level,
      faces: [drownedCrewBossFace(level), drownedAnchormanFace(level)],
      abilities: drownedAbilities(level),
    })),
    pendingRuleDetails: [...pendingRuleDetails],
    setup: buildCoveDrownedCrewIContent().setup,
  };
}
