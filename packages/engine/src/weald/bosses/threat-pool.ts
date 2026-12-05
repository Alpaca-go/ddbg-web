import type { CampaignLevel } from "../../../../data/src/shared/quests/basic-quests";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import {
  actAdvanceLocationThreatDrawBlocked,
  expansionBossDefeatsForActAdvance,
  locationThreatPool,
  useLocationThreatPoolOnActAdvance,
} from "../../core/bosses/location-threat-pool";

export {
  actAdvanceLocationThreatDrawBlocked,
  expansionBossDefeatsForActAdvance,
  locationThreatPool,
  useLocationThreatPoolOnActAdvance,
};

/** @deprecated 名称沿用 Weald；语义同 `locationThreatPool`。 */
export function wealdThreatPool(
  d: Pick<
    DungeonState,
    | "contentPacks"
    | "defeatedRuinsBossIdentities"
    | "defeatedWealdBossIdentities"
    | "defeatedCoveBossIdentities"
    | "wealdHigherBosses"
  >,
  level: CampaignLevel,
): readonly string[] {
  return locationThreatPool(d, level);
}
