import {
  COLLECTOR_ACTIONS_PER_ROUND,
  COLLECTOR_CURIO_THEFT_MAX_ROLL,
  COLLECTOR_CAMP_REST_POINTS,
} from "../../../../../data/src/core/bosses/collector";
import { PROPHET_ACTIONS_PER_ROUND } from "../../../../../data/src/core/bosses/prophet";
import { prophetRoundHooks } from "../prophet/prophet-i";
import { getBossScript, registerBossScript } from "../registry";
import { DEFAULT_BOSS_BATTLE_RULES } from "../rules";
import {
  defaultBossSlotPlacementHook,
  defaultFaceTheThreatEmbarkHook,
} from "../default-boss-hooks";
import { RUINS_COMBAT_LEVELS } from "./ruins-combat-levels";
import { collectorCollectedPartStance } from "../collector/collector-i";
import type { BossScriptDefinition, HigherRuinsThreat } from "../types";

type Kind = HigherRuinsThreat["kind"];
const threat = (kind: Kind, amount: number, source: string): HigherRuinsThreat => ({
  status: "ok",
  effect: "ruinsHigherThreat",
  kind,
  amount,
  sourceAbilityCardId: source,
  rulesRef: ["R11", "R32–35", source],
});

export const higherRuinsBossScripts: readonly BossScriptDefinition[] = [
  ...RUINS_COMBAT_LEVELS.prophet.slice(1).map((row, index): BossScriptDefinition => ({
    id: row.script,
    displayName: `Prophet ${index === 0 ? "II" : "III"}`,
    rules: DEFAULT_BOSS_BATTLE_RULES,
    combatEntry: {
      descriptionAbilityCardId: row.description,
      combatAbilityCardId: row.ability,
      combatMonsterCardId: row.card,
      printedInitiativeCards: PROPHET_ACTIONS_PER_ROUND,
      printedActionsPerRound: PROPHET_ACTIONS_PER_ROUND,
    },
    hooks: {
      faceTheThreatEmbark: defaultFaceTheThreatEmbarkHook,
      bossSlotPlacement: defaultBossSlotPlacementHook,
      threatPassiveDungeon: () => ({
        status: "ok",
        effect: "ruinsHigherThreat",
        kind: index === 0 ? "scoutStress" : "unholySpawnStress",
        amount: 1,
        sourceAbilityCardId: row.ability,
        rulesRef: [row.ability],
      }),
      threatPassiveHamlet: () => ({
        status: "ok",
        effect: "tavernStressRecoveryDelta",
        recoveryDelta: index === 0 ? -2 : -3,
        sourceAbilityCardId: row.ability,
        rulesRef: [row.ability],
      }),
      ...prophetRoundHooks(row.ability),
    },
  })),
  ...RUINS_COMBAT_LEVELS.collector.slice(1).map((row, index): BossScriptDefinition => ({
    id: row.script,
    displayName: `Collector ${index === 0 ? "II" : "III"}`,
    rules: DEFAULT_BOSS_BATTLE_RULES,
    combatEntry: {
      descriptionAbilityCardId: row.description,
      combatAbilityCardId: row.ability,
      combatMonsterCardId: row.card,
      printedInitiativeCards: COLLECTOR_ACTIONS_PER_ROUND,
      printedActionsPerRound: COLLECTOR_ACTIONS_PER_ROUND,
    },
    hooks: {
      faceTheThreatEmbark: defaultFaceTheThreatEmbarkHook,
      bossSlotPlacement: defaultBossSlotPlacementHook,
      threatPassiveDungeon: () =>
        threat(
          index === 0 ? "curioTheft" : "campFour",
          index === 0 ? COLLECTOR_CURIO_THEFT_MAX_ROLL : COLLECTOR_CAMP_REST_POINTS,
          row.ability,
        ),
      threatPassiveHamlet: () =>
        threat(index === 0 ? "hamletGoldTheft" : "hamletTrinketTheft", 1, row.ability),
      monsterTurnActionCount: () => ({ status: "ok", value: COLLECTOR_ACTIONS_PER_ROUND }),
      collectAll: () => ({
        status: "ok",
        effect: "summonThreeCollectedIfNoneInPlayAtTurnStart",
        sourceAbilityCardId: row.ability,
        rulesRef: [row.ability],
      }),
      summon: (ctx) =>
        ctx.purpose === "collectAllPart" && ctx.collectedPart
          ? {
              status: "ok",
              value: {
                summonMonsterCardId: row.collected[ctx.collectedPart],
                collectedPart: ctx.collectedPart,
                fixedStance: collectorCollectedPartStance(ctx.collectedPart),
                miniaturePlacement: "stanceArea",
                rulesRef: [row.ability],
              },
            }
          : { status: "notApplicable", message: "仅 Collect All 召唤", rulesRef: [row.ability] },
    },
  })),
  ...RUINS_COMBAT_LEVELS.fanatic.slice(1).map((row, index): BossScriptDefinition => ({
    id: row.script,
    displayName: `Fanatic ${index === 0 ? "II" : "III"}`,
    rules: DEFAULT_BOSS_BATTLE_RULES,
    combatEntry: {
      descriptionAbilityCardId: row.description,
      combatAbilityCardId: row.ability,
      combatMonsterCardId: row.card,
      printedInitiativeCards: 4,
      printedActionsPerRound: 3,
    },
    hooks: {
      faceTheThreatEmbark: defaultFaceTheThreatEmbarkHook,
      bossSlotPlacement: defaultBossSlotPlacementHook,
      threatPassiveDungeon: () => threat("battleMarkAll", index === 0 ? 3 : 2, row.ability),
      threatPassiveHamlet: () =>
        threat(index === 0 ? "hamletSkillDebuff" : "lynchMob", index === 0 ? 4 : 2, row.ability),
      monsterTurnActionCount: () => ({ status: "ok", value: 3 }),
      sentenceRendered: () => ({
        status: "ok",
        effect: "moveTowardClosestHeroOrTossIntoPyreArea",
        sourceAbilityCardId: row.ability,
        rulesRef: ["R39", row.ability],
      }),
      pitToss: () => ({
        status: "ok",
        effect: "tossReachHeroIntoPyreArea",
        sourceAbilityCardId: row.ability,
        rulesRef: ["R39", row.ability],
      }),
      summon: (ctx) =>
        ctx.purpose === "battleStartPyre"
          ? {
              status: "ok",
              value: {
                summonMonsterCardId: row.pyre,
                fixedStance: "ranged",
                miniaturePlacement: "stanceArea",
                rulesRef: ["R39", row.ability],
              },
            }
          : { status: "notApplicable", message: "狂信者三招无召唤", rulesRef: [row.ability] },
    },
  })),
];

export function ensureHigherRuinsBossScriptsRegistered(): void {
  for (const script of higherRuinsBossScripts)
    if (!getBossScript(script.id)) registerBossScript(script);
}
