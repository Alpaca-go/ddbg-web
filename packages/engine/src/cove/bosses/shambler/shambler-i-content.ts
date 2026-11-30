import printed from "../../../../../data/normalized/extension/cove/shambler_i.json";
import { coveShamblerContentSchema } from "../../../../../data/src/cove/bosses/shambler/shambler";

export const COVE_SHAMBLER_I_CONTENT = coveShamblerContentSchema.parse(printed);
export const SHAMBLER_I_SCRIPT_ID = "boss:cove:shambler:1" as const;
export const SHAMBLER_I_DEPLOYMENT_ENTRY = {
  descriptionAbilityCardId: COVE_SHAMBLER_I_CONTENT.abilities.descriptionCardId,
  combatAbilityCardId: COVE_SHAMBLER_I_CONTENT.abilities.combatCardId,
  combatMonsterCardId: COVE_SHAMBLER_I_CONTENT.faces[0]!.rawId,
  printedInitiativeCards: COVE_SHAMBLER_I_CONTENT.setup.monsterInitiativeCards,
  printedActionsPerRound: COVE_SHAMBLER_I_CONTENT.abilities.actionsPerRound,
};
export const SHAMBLER_I_TENTACLE_MONSTER_CARD_ID = COVE_SHAMBLER_I_CONTENT.faces[1]!.rawId;
