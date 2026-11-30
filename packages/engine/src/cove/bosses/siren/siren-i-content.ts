import printed from "../../../../../data/normalized/extension/cove/siren_i.json";
import { coveSirenContentSchema } from "../../../../../data/src/cove/bosses/siren/siren";

export const COVE_SIREN_I_CONTENT = coveSirenContentSchema.parse(printed);

export const SIREN_I_SCRIPT_ID = "boss:cove:siren:1" as const;

export const SIREN_I_DEPLOYMENT_ENTRY = {
  descriptionAbilityCardId: COVE_SIREN_I_CONTENT.abilities.descriptionCardId,
  combatAbilityCardId: COVE_SIREN_I_CONTENT.abilities.combatCardId,
  combatMonsterCardId: COVE_SIREN_I_CONTENT.faces[0]!.rawId,
  printedInitiativeCards: COVE_SIREN_I_CONTENT.setup.monsterInitiativeCards,
  printedActionsPerRound: COVE_SIREN_I_CONTENT.abilities.actionsPerRound,
};

export const SIREN_I_DEVOUR_SUMMON_CARD_ID = COVE_SIREN_I_CONTENT.abilities.devourSummonCardId;
export const SIREN_I_PRESSURE_SUMMON_CARD_ID =
  COVE_SIREN_I_CONTENT.abilities.pressureCrashSummonCardId;
export const SIREN_I_DEVOUR_SKILL_SLOT = COVE_SIREN_I_CONTENT.abilities.devourSkillSlot;
export const SIREN_I_PRESSURE_SKILL_SLOT = COVE_SIREN_I_CONTENT.abilities.pressureCrashSkillSlot;

/** @deprecated 沿用 Devour slot；历史名称 High Tide */
export const SIREN_I_HIGH_TIDE_SKILL_SLOT = SIREN_I_DEVOUR_SKILL_SLOT;
/** @deprecated 使用 `SIREN_I_DEVOUR_SUMMON_CARD_ID` */
export const SIREN_I_PELAGIC_MONSTER_CARD_ID = SIREN_I_DEVOUR_SUMMON_CARD_ID;
