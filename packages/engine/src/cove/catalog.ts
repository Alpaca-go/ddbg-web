import type { CampaignLevel } from "../../../data/src/shared/quests/basic-quests";
import { COVE_SIREN_HIGHER_CONTENT } from "./bosses/siren/siren-higher-content";
import { SIREN_I_DESCRIPTION_ABILITY_CARD_ID } from "./bosses/siren/siren-i";
import { SHAMBLER_I_DESCRIPTION_ABILITY_CARD_ID } from "./bosses/shambler/shambler-i";
import { COVE_DROWNED_CREW_HIGHER_CONTENT } from "./bosses/drowned-crew/drowned-crew-higher-content";
import { DROWNED_CREW_I_DESCRIPTION_ABILITY_CARD_ID } from "./bosses/drowned-crew/drowned-crew-i";
/** Cove 三 Boss（spec 扩展 §2.3；迫近威胁池与 Face the Threat 出征门已接线）。 */
export type CoveBossIdentity = "siren" | "shambler" | "drownedCrew";

export const COVE_BOSS_DESCRIPTION_CARD_ID: Record<
  CoveBossIdentity,
  Record<CampaignLevel, string | undefined>
> = {
  siren: {
    1: SIREN_I_DESCRIPTION_ABILITY_CARD_ID,
    2: COVE_SIREN_HIGHER_CONTENT.cards[0]!.abilities.descriptionCardId,
    3: COVE_SIREN_HIGHER_CONTENT.cards[1]!.abilities.descriptionCardId,
  },
  shambler: {
    1: SHAMBLER_I_DESCRIPTION_ABILITY_CARD_ID,
    2: "boss_ability:cove:p002",
    3: "boss_ability:cove:p003",
  },
  drownedCrew: {
    1: DROWNED_CREW_I_DESCRIPTION_ABILITY_CARD_ID,
    2: COVE_DROWNED_CREW_HIGHER_CONTENT.cards[0]!.abilities.descriptionCardId,
    3: COVE_DROWNED_CREW_HIGHER_CONTENT.cards[1]!.abilities.descriptionCardId,
  },
};

export const COVE_BOSS_IDENTITIES: readonly CoveBossIdentity[] = [
  "siren",
  "shambler",
  "drownedCrew",
];
