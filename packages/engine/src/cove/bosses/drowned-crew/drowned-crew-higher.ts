import { COVE_DROWNED_CREW_HIGHER_CONTENT } from "./drowned-crew-higher-content";
import { DEFAULT_BOSS_BATTLE_RULES } from "../../../core/bosses/rules";
import {
  defaultBossSlotPlacementHook,
  defaultFaceTheThreatEmbarkHook,
} from "../../../core/bosses/default-boss-hooks";
import { getBossScript, registerBossScript } from "../../../core/bosses/registry";
import type {
  BossScriptDefinition,
  BossSummonOk,
  BossThreatPassiveDungeonResult,
  BossThreatPassiveHamletResult,
} from "../../../core/bosses/types";
import {
  drownedCrewAnchormanSummonStances,
  drownedCrewThreatPassiveDungeon,
  drownedCrewThreatPassiveHamlet,
} from "./drowned-crew-shared";

const scripts: BossScriptDefinition[] = COVE_DROWNED_CREW_HIGHER_CONTENT.cards.map(
  (card): BossScriptDefinition => ({
    id: `boss:cove:drowned-crew:${card.level}`,
    displayName: `Drowned Crew ${card.level === 2 ? "II" : "III"}`,
    rules: DEFAULT_BOSS_BATTLE_RULES,
    notes:
      "R38：先攻 2、ACTIONS / Round: 2；All Hands On Deck 已声明；Shanties / Repay 威胁运行时已接（召唤落点 hold）。",
    combatEntry: {
      descriptionAbilityCardId: card.abilities.descriptionCardId,
      combatAbilityCardId: card.abilities.combatCardId,
      combatMonsterCardId: card.faces[0].rawId,
      printedInitiativeCards: COVE_DROWNED_CREW_HIGHER_CONTENT.setup.monsterInitiativeCards,
      printedActionsPerRound: card.abilities.actionsPerRound,
    },
    hooks: {
      threatPassiveDungeon: (): BossThreatPassiveDungeonResult =>
        drownedCrewThreatPassiveDungeon(card.abilities),
      threatPassiveHamlet: (): BossThreatPassiveHamletResult =>
        drownedCrewThreatPassiveHamlet(card.abilities),
      faceTheThreatEmbark: defaultFaceTheThreatEmbarkHook,
      bossSlotPlacement: defaultBossSlotPlacementHook,
      monsterTurnActionCount: () => ({ status: "ok", value: 2 }),
      summon: (ctx): BossSummonOk | { status: "stub"; message: string; hold?: string } => {
        if (ctx.purpose === "allHandsOnDeck") {
          return {
            status: "ok",
            value: {
              summonMonsterCardId: card.abilities.anchormanSummonCardId,
              miniaturePlacement: "stanceArea",
              rulesRef: ["R31", "R-034", "R38", card.abilities.combatCardId],
            },
          };
        }
        return {
          status: "stub",
          message: `Drowned Crew ${card.level}：该召唤时机未接`,
        };
      },
    },
  }),
);

export function drownedCrewHigherAnchormanOpeningStances(): readonly ["ranged", "support"] {
  return drownedCrewAnchormanSummonStances();
}

export function ensureDrownedCrewHigherScriptsRegistered(): void {
  for (const script of scripts) if (!getBossScript(script.id)) registerBossScript(script);
}

export {
  DROWNED_CREW_II_SCRIPT_ID,
  DROWNED_CREW_III_SCRIPT_ID,
} from "./drowned-crew-higher-content";
