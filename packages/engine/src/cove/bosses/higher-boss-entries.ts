import { COVE_DROWNED_CREW_HIGHER_CONTENT } from "./drowned-crew/drowned-crew-higher-content";
import { COVE_SHAMBLER_HIGHER_CONTENT } from "./shambler/shambler-higher-content";
import { COVE_SIREN_HIGHER_CONTENT } from "./siren/siren-higher-content";

/** 已注册 Cove II／III 战斗入口；与 Weald 高等级条目同构，供 Face the Threat R-124 匹配。 */
export const COVE_HIGHER_BOSS_ENTRIES = [
  ...COVE_SIREN_HIGHER_CONTENT.cards.map((c) => ({
    scriptId: `boss:cove:siren:${c.level}` as const,
    descriptionAbilityCardId: c.abilities.descriptionCardId,
    combatAbilityCardId: c.abilities.combatCardId,
    combatMonsterCardId: c.faces[0]!.rawId,
    printedInitiativeCards: COVE_SIREN_HIGHER_CONTENT.setup.monsterInitiativeCards,
    printedActionsPerRound: c.abilities.actionsPerRound,
  })),
  ...COVE_SHAMBLER_HIGHER_CONTENT.cards.map((c) => ({
    scriptId: `boss:cove:shambler:${c.level}` as const,
    descriptionAbilityCardId: c.abilities.descriptionCardId,
    combatAbilityCardId: c.abilities.combatCardId,
    combatMonsterCardId: c.faces[0]!.rawId,
    printedInitiativeCards: COVE_SHAMBLER_HIGHER_CONTENT.setup.monsterInitiativeCards,
    printedActionsPerRound: c.abilities.actionsPerRound,
  })),
  ...COVE_DROWNED_CREW_HIGHER_CONTENT.cards.map((c) => ({
    scriptId: `boss:cove:drowned-crew:${c.level}` as const,
    descriptionAbilityCardId: c.abilities.descriptionCardId,
    combatAbilityCardId: c.abilities.combatCardId,
    combatMonsterCardId: c.faces[0]!.rawId,
    printedInitiativeCards: COVE_DROWNED_CREW_HIGHER_CONTENT.setup.monsterInitiativeCards,
    printedActionsPerRound: c.abilities.actionsPerRound,
  })),
];
