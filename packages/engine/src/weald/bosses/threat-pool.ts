import type { CampaignLevel } from "../../../../data/src/core/quests/basic-quests";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { locationThreatPool } from "../../core/bosses/location-threat-pool";

/** W3：完整启用地点描述池；未实现战斗的 Boss 不能从概率池剔除。 */
export function wealdThreatPool(
  d: Pick<
    DungeonState,
    | "contentPacks"
    | "defeatedRuinsBossIdentities"
    | "defeatedWealdBossIdentities"
    | "defeatedCoveBossIdentities"
    | "wealdHigherBosses"
    | "coveHigherBosses"
  >,
  level: CampaignLevel,
): readonly string[] {
  return locationThreatPool(d, level);
}
