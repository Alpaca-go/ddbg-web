import type { CampaignLevel } from "../../../data/src/shared/quests/basic-quests";
import { SWINE_PRINCE_I_DESCRIPTION_ABILITY_CARD_ID } from "./bosses/swine-prince/swine-prince-i";
import {
  FLESH_II_DESCRIPTION_CARD_ID,
  FLESH_III_DESCRIPTION_CARD_ID,
} from "./bosses/flesh/flesh-higher";
import { FLESH_I_DESCRIPTION_ABILITY_CARD_ID } from "./bosses/flesh/flesh-i";
import {
  vvulfIIContent,
  vvulfIIIContent,
} from "../../../data/src/warrens/bosses/vvulf/vvulf-higher";
import { vvulfIContent } from "../../../data/src/warrens/bosses/vvulf/vvulf";
import {
  SWINE_PRINCE_II_DESCRIPTION_CARD_ID,
  SWINE_PRINCE_III_DESCRIPTION_CARD_ID,
} from "./bosses/swine-prince/swine-prince-higher";
/** Warrens 三位 Boss 的地点身份。 */
export type WarrensBossIdentity = "swinePrince" | "flesh" | "brigandVvulf";

export const WARRENS_BOSS_DESCRIPTION_CARD_ID: Record<
  WarrensBossIdentity,
  Record<CampaignLevel, string | undefined>
> = {
  swinePrince: {
    1: SWINE_PRINCE_I_DESCRIPTION_ABILITY_CARD_ID,
    2: SWINE_PRINCE_II_DESCRIPTION_CARD_ID,
    3: SWINE_PRINCE_III_DESCRIPTION_CARD_ID,
  },
  flesh: {
    1: FLESH_I_DESCRIPTION_ABILITY_CARD_ID,
    2: FLESH_II_DESCRIPTION_CARD_ID,
    3: FLESH_III_DESCRIPTION_CARD_ID,
  },
  brigandVvulf: {
    1: vvulfIContent.abilities.descriptionCardId,
    2: vvulfIIContent.abilities.descriptionCardId,
    3: vvulfIIIContent.abilities.descriptionCardId,
  },
};

export const WARRENS_BOSS_IDENTITIES: readonly WarrensBossIdentity[] = [
  "swinePrince",
  "flesh",
  "brigandVvulf",
];
