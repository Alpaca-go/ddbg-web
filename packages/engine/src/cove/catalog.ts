import type { CampaignLevel } from "../../../data/src/core/quests/basic-quests";
import { COVE_SIREN_HIGHER_CONTENT } from "./bosses/siren/siren-higher-content";
import { SIREN_I_DESCRIPTION_ABILITY_CARD_ID } from "./bosses/siren/siren-i";
import { SHAMBLER_I_DESCRIPTION_ABILITY_CARD_ID } from "./bosses/shambler/shambler-i";
/** Cove 三 Boss（spec 扩展 §2.3；迫近威胁池接线仍 hold）。 */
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
    1: undefined,
    2: undefined,
    3: undefined,
  },
};

export const COVE_BOSS_IDENTITIES: readonly CoveBossIdentity[] = [
  "siren",
  "shambler",
  "drownedCrew",
];
