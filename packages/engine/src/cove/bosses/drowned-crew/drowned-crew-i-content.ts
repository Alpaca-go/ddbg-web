import printed from "../../../../../data/normalized/extension/cove/drowned_crew_i.json";
import { coveDrownedCrewContentSchema } from "../../../../../data/src/cove/bosses/drowned-crew/drowned-crew";

export const COVE_DROWNED_CREW_I_CONTENT = coveDrownedCrewContentSchema.parse(printed);

export const DROWNED_CREW_I_SCRIPT_ID = "boss:cove:drowned-crew:1" as const;

export const DROWNED_CREW_I_DEPLOYMENT_ENTRY = {
  descriptionAbilityCardId: COVE_DROWNED_CREW_I_CONTENT.abilities.descriptionCardId,
  combatAbilityCardId: COVE_DROWNED_CREW_I_CONTENT.abilities.combatCardId,
  combatMonsterCardId: COVE_DROWNED_CREW_I_CONTENT.faces[0]!.rawId,
  printedInitiativeCards: COVE_DROWNED_CREW_I_CONTENT.setup.monsterInitiativeCards,
  printedActionsPerRound: COVE_DROWNED_CREW_I_CONTENT.abilities.actionsPerRound,
};

export const DROWNED_CREW_I_ANCHORMAN_SUMMON_CARD_ID =
  COVE_DROWNED_CREW_I_CONTENT.abilities.anchormanSummonCardId;
