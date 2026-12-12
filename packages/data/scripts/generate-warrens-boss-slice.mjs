#!/usr/bin/env node
/**
 * 从已核准的 I 级目录和高等级卡面参数生成 Warrens Boss II／III 级目录。
 */
import fs from "node:fs";
import path from "node:path";
import { URL, fileURLToPath } from "node:url";
import { log } from "node:console";

const dataRoot = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const outDir = path.join(dataRoot, "normalized/extension/warrens");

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

const fleshI = JSON.parse(fs.readFileSync(path.join(outDir, "flesh_i.json"), "utf8"));
const fleshHigher = {
  schema: "ddbg-warrens-flesh-higher-v0",
  combatReady: true,
  runtimeReady: true,
  sources: fleshI.sources,
  cards: [
    {
      level: 2,
      sharedLife: 123,
      speeds: [2, 2, 3, 3],
      dodges: [2, 2, 3, 1],
      attackValues: [
        [10, 11, 17],
        [10, 4, 7],
        [11, 7, 14],
        [10, 8, 12],
      ],
      damageOverTime: 2,
      descriptionCardId: "boss_ability:warrens:p014",
      combatCardId: "boss_ability:warrens:p017",
      dungeonThreat: "Bigger Troubles",
      hamletThreat: "Creeping Sickness II",
    },
    {
      level: 3,
      sharedLife: 155,
      speeds: [2, 2, 3, 3],
      dodges: [3, 3, 4, 2],
      attackValues: [
        [11, 14, 22],
        [11, 5, 10],
        [12, 9, 17],
        [11, 10, 17],
      ],
      damageOverTime: 3,
      descriptionCardId: "boss_ability:warrens:p015",
      combatCardId: "boss_ability:warrens:p018",
      dungeonThreat: "Huge Troubles",
      hamletThreat: "Creeping Sickness III",
    },
  ].map(
    ({
      level,
      sharedLife,
      speeds,
      dodges,
      attackValues,
      damageOverTime,
      descriptionCardId,
      combatCardId,
      dungeonThreat,
      hamletThreat,
    }) => ({
      level,
      sharedLife,
      faces: fleshI.faces.map((face, index) => {
        const [accuracy, amount, criticalAmount] = attackValues[index];
        const [skill] = face.skills;
        const healing = skill.rollKind === "heal";
        return {
          ...face,
          rawId: `monster_medium:warrens:p0${23 + level - 1 + index * 3}`,
          level,
          sharedLife,
          speed: speeds[index],
          dodge: dodges[index],
          skills: [
            {
              ...skill,
              accuracy,
              ...(healing
                ? { heal: amount, critHeal: criticalAmount }
                : { damage: amount, critDamage: criticalAmount }),
              effects: skill.effects.map((effect) =>
                effect.kind === "bleed" || effect.kind === "blight"
                  ? { ...effect, amount: damageOverTime, duration: 3 }
                  : effect,
              ),
            },
          ],
        };
      }),
      abilities: {
        descriptionCardId,
        combatCardId,
        threats: {
          dungeon: {
            name: dungeonThreat,
            subtitle: hamletThreat,
            drawUntilLargeMonster: true,
            ...(level === 3 ? { excludeLevelOneLarge: true } : {}),
          },
          hamlet: {
            name: hamletThreat,
            subtitle: dungeonThreat,
            woundsPerUnvisitedBuilding: level,
          },
        },
      },
    }),
  ),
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
  "flesh_higher.json": fleshHigher,
  "vvulf_higher.json": vvulfHigher,
};
for (const [name, data] of Object.entries(files)) {
  fs.writeFileSync(path.join(outDir, name), `${JSON.stringify(data, null, 1)}\n`);
}
log("Wrote", Object.keys(files).join(", "));
