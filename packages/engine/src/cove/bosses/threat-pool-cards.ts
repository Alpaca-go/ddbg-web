import type { CampaignLevel } from "../../../../data/src/shared/quests/basic-quests";
import {
  COVE_BOSS_DESCRIPTION_CARD_ID,
  COVE_BOSS_IDENTITIES,
  type CoveBossIdentity,
} from "../catalog";

/** Cove 描述卡入池贡献；独立模块避免 `location-threat-pool` ↔ `threat-description-catalog` 循环依赖。 */
export function coveBossThreatDescriptionCards(
  level: CampaignLevel,
  defeated: readonly CoveBossIdentity[],
): readonly string[] {
  if (
    new Set(defeated).size !== defeated.length ||
    defeated.some((id) => !COVE_BOSS_IDENTITIES.includes(id))
  )
    throw new Error("Cove Boss 击败记录无效");
  return COVE_BOSS_IDENTITIES.filter((id) => !defeated.includes(id)).map(
    (id) => COVE_BOSS_DESCRIPTION_CARD_ID[id][level]!,
  );
}
