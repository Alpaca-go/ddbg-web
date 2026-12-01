import { getBossScript, registerBossScript } from "../../../core/bosses/registry";
import { DEFAULT_BOSS_BATTLE_RULES } from "../../../core/bosses/rules";
import {
  defaultBossSlotPlacementHook,
  defaultFaceTheThreatEmbarkHook,
} from "../../../core/bosses/default-boss-hooks";
import type { BossScriptDefinition, BossSummonOk } from "../../../core/bosses/types";
import {
  COVE_DROWNED_CREW_I_CONTENT,
  DROWNED_CREW_I_ANCHORMAN_SUMMON_CARD_ID,
  DROWNED_CREW_I_DEPLOYMENT_ENTRY,
  DROWNED_CREW_I_SCRIPT_ID,
} from "./drowned-crew-i-content";
import {
  drownedCrewAnchormanSummonStances,
  drownedCrewThreatPassiveDungeon,
  drownedCrewThreatPassiveHamlet,
} from "./drowned-crew-shared";

export {
  DROWNED_CREW_I_SCRIPT_ID,
  DROWNED_CREW_I_ANCHORMAN_SUMMON_CARD_ID,
} from "./drowned-crew-i-content";

export const DROWNED_CREW_I_COMBAT_ABILITY_CARD_ID =
  COVE_DROWNED_CREW_I_CONTENT.abilities.combatCardId;
export const DROWNED_CREW_I_COMBAT_MONSTER_CARD_ID = COVE_DROWNED_CREW_I_CONTENT.faces[0]!.rawId;
export const DROWNED_CREW_I_DESCRIPTION_ABILITY_CARD_ID =
  COVE_DROWNED_CREW_I_CONTENT.abilities.descriptionCardId;

export const drownedCrewIBossScript: BossScriptDefinition = {
  id: DROWNED_CREW_I_SCRIPT_ID,
  displayName: "Drowned Crew I",
  rules: DEFAULT_BOSS_BATTLE_RULES,
  notes:
    "R38：先攻 2、ACTIONS / Round: 2；All Hands On Deck 已接；Merry/Haunted/Eldritch Shanties 与 Repay 威胁运行时已接（召唤落点 hold）。",
  combatEntry: DROWNED_CREW_I_DEPLOYMENT_ENTRY,
  hooks: {
    threatPassiveDungeon: () =>
      drownedCrewThreatPassiveDungeon(COVE_DROWNED_CREW_I_CONTENT.abilities),
    threatPassiveHamlet: () =>
      drownedCrewThreatPassiveHamlet(COVE_DROWNED_CREW_I_CONTENT.abilities),
    faceTheThreatEmbark: defaultFaceTheThreatEmbarkHook,
    bossSlotPlacement: defaultBossSlotPlacementHook,
    monsterTurnActionCount: () => ({ status: "ok", value: 2 }),
    summon: (ctx): BossSummonOk | { status: "stub"; message: string; hold?: string } => {
      if (ctx.purpose === "allHandsOnDeck") {
        return {
          status: "ok",
          value: {
            summonMonsterCardId: DROWNED_CREW_I_ANCHORMAN_SUMMON_CARD_ID,
            miniaturePlacement: "stanceArea",
            rulesRef: ["R31", "R-034", "R38", DROWNED_CREW_I_COMBAT_ABILITY_CARD_ID],
          },
        };
      }
      return {
        status: "stub",
        message: "Drowned Crew I：该召唤时机未接",
        hold: "R38 / Drowned Crew",
      };
    },
  },
};

export function drownedCrewIAnchormanOpeningStances(): readonly ["ranged", "support"] {
  return drownedCrewAnchormanSummonStances();
}

export function ensureDrownedCrewIBossScriptRegistered(): void {
  if (getBossScript(DROWNED_CREW_I_SCRIPT_ID)) return;
  registerBossScript(drownedCrewIBossScript);
}
