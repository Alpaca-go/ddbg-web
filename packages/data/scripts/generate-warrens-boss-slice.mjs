#!/usr/bin/env node
/**
 * 一次性生成 Warrens Boss normalized JSON（slice 5）。
 * 数据来源：packages/data/extract/extension/warrens/raw/*.json
 */
import fs from "node:fs";
import path from "node:path";
import { URL, fileURLToPath } from "node:url";
import { log } from "node:console";

const dataRoot = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const outDir = path.join(dataRoot, "normalized/extension/warrens");

const PRINT = "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_04_EN_WARRENS/";
const sources = {
  abilityFront: `${PRINT}DD_EN_WARRENS_CARDS_70_120_Boss_Abilities_FRONT.pdf`,
  abilityBack: `${PRINT}DD_EN_WARRENS_CARDS_70_120_Boss_Abilities_BACK.pdf`,
  combatLargeFront: `${PRINT}DD_EN_WARRENS_CARDS_140x140_monster_large_FRONT.pdf`,
  combatLargeBack: `${PRINT}DD_EN_WARRENS_CARDS_140x140_monster_large_BACK.pdf`,
  combatMediumFront: `${PRINT}DD_EN_WARRENS_CARDS_70_120_monsters_medium_FRONT.pdf`,
  combatMediumBack: `${PRINT}DD_EN_WARRENS_CARDS_70_120_monsters_medium_BACK.pdf`,
};

function stubTile(number, name, deployment) {
  return {
    id: `room_tile:warrens:${String(number).padStart(2, "0")}`,
    rawId: `dungeon_tile:warrens:p${String(number).padStart(3, "0")}`,
    roomId: `room:warrens:${String(number).padStart(2, "0")}`,
    location: "warrens",
    number,
    name,
    source: {
      file: `${PRINT}DD_WARRENS_TILES_FRONT.pdf`,
      back: `${PRINT}DD_WARRENS_TILES_BACK.pdf`,
      page: number - 9,
      face: "front",
    },
    geometryVerified: false,
    geometryComplete: false,
    usable: false,
    pendingReview: [
      "Q-WARRENS-29：Boss 板块几何与 Room+Tile 对照待印核（R-048）；本刀不授予 usable",
    ],
    deployment: { printReview: "pending", lootAreas: [], markers: [], ...deployment },
    areas: [],
    edges: [],
    necroticFungusAreas: [],
    zeroCapacityAreas: [],
    specialRegions: [],
    wallNotes: [],
    unresolvedMarkers: ["dungeon_tile Boss 页序待 Kyries 对照 Warrens Tiles PDF"],
  };
}

const swinePrinceI = JSON.parse(fs.readFileSync(path.join(outDir, "swine_prince_i.json"), "utf8"));
const swineHigher = {
  schema: "ddbg-warrens-swine-prince-higher-v0",
  combatReady: true,
  runtimeReady: true,
  sources: swinePrinceI.sources,
  cards: [
    {
      level: 2,
      princeId: "monster_large:warrens:p006",
      wilburId: "monster_medium:warrens:p021",
      princeLife: 121,
      wilburLife: 18,
      princeAttacks: [
        [11, 9, 14],
        [11, 7, 12],
        [9, 9, 14],
      ],
      wilburAttack: [12, 2, 4],
      abilities: {
        descriptionCardId: "boss_ability:warrens:p008",
        combatCardId: "boss_ability:warrens:p011",
        enragedDamage: 12,
        threats: {
          dungeon: { name: "Bestial Bloodlust", effect: "beastMonsterDamageBonus", amount: 4 },
          hamlet: {
            name: "Uneasy Times II",
            effect: "survivalistProvisionDiceReduction",
            amount: 1,
          },
        },
      },
    },
    {
      level: 3,
      princeId: "monster_large:warrens:p007",
      wilburId: "monster_medium:warrens:p022",
      princeLife: 171,
      wilburLife: 23,
      princeAttacks: [
        [12, 12, 20],
        [12, 9, 15],
        [10, 12, 20],
      ],
      wilburAttack: [12, 3, 6],
      abilities: {
        descriptionCardId: "boss_ability:warrens:p009",
        combatCardId: "boss_ability:warrens:p012",
        enragedDamage: 18,
        threats: {
          dungeon: { name: "Bestial Frenzy", effect: "beastMonsterDamageBonus", amount: 6 },
          hamlet: {
            name: "Uneasy Times III",
            effect: "survivalistProvisionDiceReduction",
            amount: 2,
          },
        },
      },
    },
  ].map(
    ({
      level,
      princeId,
      wilburId,
      princeLife,
      wilburLife,
      princeAttacks,
      wilburAttack,
      abilities,
    }) => ({
      level,
      faces: [
        {
          ...swinePrinceI.faces[0],
          rawId: princeId,
          level,
          life: princeLife,
          dodge: level - 1,
          skills: swinePrinceI.faces[0].skills.map((skill, index) => {
            const [accuracy, damage, critDamage] = princeAttacks[index];
            return {
              ...skill,
              accuracy,
              damage,
              critDamage,
              effects: skill.effects.map((effect) =>
                effect.kind === "damageBonusVsMarked" ? { ...effect, amount: damage } : effect,
              ),
            };
          }),
        },
        {
          ...swinePrinceI.faces[1],
          rawId: wilburId,
          level,
          life: wilburLife,
          dodge: level + 1,
          skills: swinePrinceI.faces[1].skills.map((skill) => {
            const [accuracy, damage, critDamage] = wilburAttack;
            return { ...skill, accuracy, damage, critDamage };
          }),
        },
      ],
      abilities,
      setup: swinePrinceI.setup,
    }),
  ),
};

function fleshPart(part, level, page, life, speed, skill) {
  const ids = {
    head: ["head", "Maws of Life"],
    bone: ["bone", "Bone Zephyr"],
    heart: ["heart", "Sanguine Stroke"],
    butt: ["butt", "Undulating Invasion"],
  };
  const [role, defaultName] = ids[part];
  return {
    role,
    rawId: `monster_medium:warrens:p${String(page).padStart(3, "0")}`,
    face: "front",
    name: `Flesh ${role[0].toUpperCase()}${role.slice(1)}`,
    level,
    types: ["eldritch"],
    stanceSlots: 1,
    sharedLife: life,
    speed,
    dodge: 0,
    resistances: [],
    immunities: [],
    skills: [{ slot: 1, name: skill?.name ?? defaultName, ...skill }],
    selection: [{ min: 1, max: 10, slot: 1 }],
  };
}

const fleshI = {
  schema: "ddbg-warrens-flesh-i-v0",
  combatReady: false,
  runtimeReady: false,
  pendingReview: ["Q-WARRENS-31：四部位 morph 表与共享 Life 运行时 hold；仅登记印刷目录"],
  sources: {
    combatFront: sources.combatMediumFront,
    combatBack: sources.combatMediumBack,
    abilityFront: sources.abilityFront,
    abilityBack: sources.abilityBack,
  },
  oneBodySharedLife: 93,
  faces: [
    fleshPart("head", 1, 23, 93, 1, {
      target: "closest",
      range: 0,
      maxTargets: 1,
      crit: 1,
      critDamage: 14,
      accuracy: 9,
      damage: 8,
      effects: [{ kind: "pendingIcon", note: "debuff 2t" }],
    }),
    fleshPart("bone", 1, 26, 93, 1, {
      target: "mostStressed",
      range: 1,
      maxTargets: 1,
      crit: 1,
      critDamage: 6,
      accuracy: 9,
      damage: 3,
      effects: [{ kind: "pendingIcon", note: "debuff 1t" }],
    }),
    fleshPart("heart", 1, 29, 93, 1, {
      target: "closest",
      range: 2,
      maxTargets: 2,
      crit: 2,
      critDamage: 11,
      accuracy: 10,
      damage: 6,
      effects: [],
    }),
    fleshPart("butt", 1, 32, 93, 0, {
      target: "furthest",
      range: 1,
      maxTargets: 1,
      crit: 1,
      critDamage: 9,
      accuracy: 9,
      damage: 6,
      effects: [{ kind: "pendingIcon", note: "blight 2t" }],
    }),
  ],
  abilities: {
    descriptionCardId: "boss_ability:warrens:p013",
    combatCardId: "boss_ability:warrens:p016",
    actionsPerRound: 4,
    ruleSummaries: [
      "One Body：四部位共享 Life；每部位每轮 1 行动；回合末其余部位向当前部位移动 1 格",
    ],
    threats: {
      dungeon: {
        name: "Big Troubles I",
        summary: "Large monster spawn gains Guard 2t",
        runtimeNote: "recordedOnly",
      },
      hamlet: {
        name: "Creeping Sickness I",
        summary: "Wounds on unvisited buildings",
        runtimeNote: "recordedOnly",
      },
    },
    dungeonThreatHigher: {
      II: { name: "Bigger Troubles II", drawUntilLargeMonster: true, implementDraw: false },
      III: { name: "Bigger Troubles III", drawUntilLargeMonster: true, implementDraw: false },
    },
  },
  setup: {
    rule: "Warrens W4",
    partStances: { head: "aggressive", bone: "defensive", heart: "ranged", butt: "support" },
    monsterInitiativeCards: 4,
    heroInitiativeCards: 4,
  },
  tile: stubTile(11, "The Flesh", {
    heroes: { aggressive: "?", defensive: "?", ranged: "?", support: "?" },
    monsters: { aggressive: "?", defensive: "?", ranged: "?", support: "?" },
  }),
};

const fleshHigher = {
  schema: "ddbg-warrens-flesh-higher-v0",
  combatReady: false,
  runtimeReady: false,
  sources: fleshI.sources,
  cards: [
    {
      level: 2,
      sharedLife: 123,
      faces: [
        fleshPart("head", 2, 24, 123, 2, {
          target: "closest",
          range: 0,
          maxTargets: 1,
          crit: 1,
          critDamage: 17,
          accuracy: 10,
          damage: 11,
          effects: [{ kind: "pendingIcon", note: "debuff 3t" }],
        }),
        fleshPart("bone", 2, 27, 123, 2, {
          target: "mostStressed",
          range: 1,
          maxTargets: 1,
          crit: 1,
          critDamage: 7,
          accuracy: 10,
          damage: 4,
          effects: [{ kind: "pendingIcon", note: "debuff 1t" }],
        }),
        fleshPart("heart", 2, 30, 123, 3, {
          target: "closest",
          range: 2,
          maxTargets: 2,
          crit: 2,
          critDamage: 14,
          accuracy: 11,
          damage: 7,
          effects: [],
        }),
        fleshPart("butt", 2, 33, 123, 1, {
          target: "furthest",
          range: 1,
          maxTargets: 1,
          crit: 1,
          critDamage: 12,
          accuracy: 10,
          damage: 8,
          effects: [{ kind: "pendingIcon", note: "blight 3t" }],
        }),
      ],
      abilities: {
        descriptionCardId: "boss_ability:warrens:p014",
        combatCardId: "boss_ability:warrens:p017",
        threats: {
          dungeon: {
            name: "Bigger Troubles II",
            drawUntilLargeMonster: true,
          },
          hamlet: { name: "Creeping Sickness II", woundsPerUnvisitedBuilding: 2 },
        },
      },
    },
    {
      level: 3,
      sharedLife: 155,
      faces: [
        fleshPart("head", 3, 25, 155, 3, {
          target: "closest",
          range: 0,
          maxTargets: 1,
          crit: 1,
          critDamage: 22,
          accuracy: 11,
          damage: 14,
          effects: [{ kind: "pendingIcon", note: "debuff 3t" }],
        }),
        fleshPart("bone", 3, 28, 155, 3, {
          target: "mostStressed",
          range: 1,
          maxTargets: 1,
          crit: 1,
          critDamage: 10,
          accuracy: 11,
          damage: 5,
          effects: [{ kind: "pendingIcon", note: "debuff 1t" }],
        }),
        fleshPart("heart", 3, 31, 155, 4, {
          target: "closest",
          range: 2,
          maxTargets: 2,
          crit: 2,
          critDamage: 17,
          accuracy: 12,
          damage: 9,
          effects: [],
        }),
        fleshPart("butt", 3, 34, 155, 2, {
          target: "furthest",
          range: 1,
          maxTargets: 1,
          crit: 1,
          critDamage: 17,
          accuracy: 11,
          damage: 10,
          effects: [{ kind: "pendingIcon", note: "blight 3t" }],
        }),
      ],
      abilities: {
        descriptionCardId: "boss_ability:warrens:p015",
        combatCardId: "boss_ability:warrens:p018",
        threats: {
          dungeon: {
            name: "Bigger Troubles III",
            drawUntilLargeMonster: true,
          },
          hamlet: { name: "Creeping Sickness III", woundsPerUnvisitedBuilding: 3 },
        },
      },
    },
  ],
};

// The reviewed I card supplies the common stance and skill structure.
const vvulfI = JSON.parse(fs.readFileSync(path.join(outDir, "vvulf_i.json"), "utf8"));
const vvulfHigher = {
  schema: "ddbg-warrens-vvulf-higher-v0",
  sources: vvulfI.sources,
  cards: [
    {
      level: 2,
      combatReady: true,
      runtimeReady: true,
      faces: [
        {
          ...vvulfI.faces[0],
          rawId: "monster_large:warrens:p003",
          level: 2,
          life: 88,
          dodge: 1,
          skills: vvulfI.faces[0].skills.map((s) =>
            s.slot === 2 ? s : { ...s, critDamage: 4, accuracy: 11, damage: 2 },
          ),
        },
      ],
      abilities: {
        descriptionCardId: "boss_ability:warrens:p002",
        combatCardId: "boss_ability:warrens:p005",
        actionsPerRound: 2,
        barrelOBombs: { removeAndDamage: 15 },
        summonCardId: "monster_medium:p024",
        threats: {
          dungeon: { name: "Brigand Assault", markDuration: 2, debuffDuration: 1 },
          hamlet: { name: "Stolen Material II", upgradeGoldIncrease: 7 },
        },
      },
    },
    {
      level: 3,
      combatReady: false,
      runtimeReady: false,
      faces: [
        {
          ...vvulfI.faces[0],
          rawId: "monster_large:warrens:p004",
          level: 3,
          life: 111,
          dodge: 2,
          skills: vvulfI.faces[0].skills.map((s) => {
            const summonRaider = { kind: "pendingIcon", note: "Summon Raider（待确认）" };
            if (s.slot === 2) return { ...s, targetEffects: [summonRaider] };
            const effects =
              s.slot === 1
                ? [
                    ...s.effects,
                    { ...summonRaider, note: "Summon Raider + Barrel O'Bombs（待确认）" },
                  ]
                : s.effects;
            return { ...s, critDamage: 6, damage: 3, accuracy: 12, effects };
          }),
        },
      ],
      abilities: {
        descriptionCardId: "boss_ability:warrens:p003",
        combatCardId: "boss_ability:warrens:p006",
        barrelOBombs: { removeAndDamage: 20 },
        reinforcements: { fusilierCard: "Brigand Raider", listedInAbility: true },
        threats: {
          dungeon: {
            name: "Brigand Onslaught",
            subtitle: "Stolen Material III",
            recordedOnly: true,
          },
          hamlet: {
            name: "Stolen Material III",
            subtitle: "Brigand Onslaught",
            recordedOnly: true,
          },
        },
      },
    },
  ],
};

fs.mkdirSync(outDir, { recursive: true });
const files = {
  "swine_prince_higher.json": swineHigher,
  "flesh_i.json": fleshI,
  "flesh_higher.json": fleshHigher,
  "vvulf_higher.json": vvulfHigher,
};
for (const [name, data] of Object.entries(files)) {
  fs.writeFileSync(path.join(outDir, name), `${JSON.stringify(data, null, 1)}\n`);
}
log("Wrote", Object.keys(files).join(", "));
