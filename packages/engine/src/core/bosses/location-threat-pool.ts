import type { CampaignLevel } from "../../../../data/src/shared/quests/basic-quests";
import type { ContentPackId } from "../../../../data/src/shared/content-packs";
import { coveBossThreatDescriptionCards } from "../../cove/bosses/threat-pool-cards";
import { imminentThreatPoolForCampaign, RUINS_BOSS_IDENTITIES } from "./threat-description-catalog";
import { WEALD_BOSS_DESCRIPTION_CARD_ID, WEALD_BOSS_IDENTITIES } from "../../weald/catalog";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import {
  validWarrensBossDefeats,
  warrensBossThreatDescriptionCards,
  warrensCampaignBossesEnabled,
} from "../../warrens/bosses/boss-act-entry";
import { vvulfIIBossScript, vvulfIIIBossScript } from "../../warrens/bosses/vvulf/vvulf-higher";
import {
  FLESH_II_DESCRIPTION_CARD_ID,
  FLESH_III_DESCRIPTION_CARD_ID,
} from "../../warrens/bosses/flesh/flesh-higher";
import {
  SWINE_PRINCE_II_DESCRIPTION_CARD_ID,
  SWINE_PRINCE_III_DESCRIPTION_CARD_ID,
} from "../../warrens/bosses/swine-prince/swine-prince-higher";

const LOCATION_EXPANSION_PACKS: readonly ContentPackId[] = ["weald", "cove", "warrens"];

function assertLocationThreatPacks(
  packs: readonly ContentPackId[] | undefined,
  warrensLevelOneQuests?: DungeonState["warrensLevelOneQuests"],
  warrensBossesEnabled = false,
) {
  if (!packs?.includes("core") || new Set(packs).size !== packs.length)
    throw new Error("地点威胁入口须显式核心包且无重复内容包（地点扩展）");
  const expansion = packs.filter(
    (p) => p !== "core" && !(p === "warrens" && warrensLevelOneQuests && !warrensBossesEnabled),
  );
  if (!expansion.length)
    throw new Error("地点威胁入口须至少启用一个已接通的扩展地点包（Weald 或 Cove）");
  if (
    expansion.some(
      (p) => !LOCATION_EXPANSION_PACKS.includes(p) || (p === "warrens" && !warrensBossesEnabled),
    )
  )
    throw new Error("地点威胁入口尚未核准 Warrens 等内容包（地点扩展）");
}

export type LocationThreatPoolContext = Pick<
  DungeonState,
  | "contentPacks"
  | "locationBossThreats"
  | "defeatedRuinsBossIdentities"
  | "defeatedWealdBossIdentities"
  | "defeatedCoveBossIdentities"
  | "defeatedWarrensBossIdentities"
  | "wealdHigherBosses"
  | "warrensLevelOneQuests"
  | "warrensLevelOneBosses"
  | "warrensVvulfI"
  | "warrensSwinePrinceII"
  | "warrensSwinePrinceIII"
  | "warrensFleshII"
  | "warrensFleshIII"
  | "warrensVvulfII"
  | "warrensVvulfIII"
>;

/** 地点战役升幕按各包已接通的等级抽威胁。 */
export function useLocationThreatPoolOnActAdvance(
  d: Pick<
    DungeonState,
    "locationBossThreats" | "contentPacks" | "wealdHigherBosses" | "warrensLevelOneBosses"
  >,
): boolean {
  if (!d.locationBossThreats) return false;
  if (d.wealdHigherBosses) return true;
  return d.contentPacks?.includes("cove") === true || warrensCampaignBossesEnabled(d);
}

/** 旧 Weald 战役只有在支持升幕后才能继续抽取。 */
export function actAdvanceLocationThreatDrawBlocked(
  d: Parameters<typeof useLocationThreatPoolOnActAdvance>[0],
  level: CampaignLevel,
): boolean {
  if (!d.locationBossThreats || level < 2) return false;
  const packs = d.contentPacks;
  return (
    packs?.includes("weald") === true &&
    !d.wealdHigherBosses &&
    !useLocationThreatPoolOnActAdvance(d)
  );
}

export function expansionBossDefeatsForActAdvance(
  d: Pick<
    DungeonState,
    | "locationBossThreats"
    | "contentPacks"
    | "wealdHigherBosses"
    | "defeatedWealdBossIdentities"
    | "defeatedCoveBossIdentities"
    | "defeatedWarrensBossIdentities"
    | "warrensLevelOneBosses"
  >,
): number {
  if (!d.locationBossThreats) return 0;
  let total = 0;
  if (d.wealdHigherBosses) total += d.defeatedWealdBossIdentities?.length ?? 0;
  if (d.contentPacks?.includes("cove")) total += d.defeatedCoveBossIdentities?.length ?? 0;
  if (warrensCampaignBossesEnabled(d)) total += d.defeatedWarrensBossIdentities?.length ?? 0;
  return total;
}

/** 已选扩展地点：按战役等级混洗各地点 Boss 描述卡；未选 Cove 不包含 Cove Boss。 */
export function locationThreatPool(
  d: LocationThreatPoolContext,
  level: CampaignLevel,
): readonly string[] {
  const packs = d.contentPacks;
  const hasWarrensBosses = warrensCampaignBossesEnabled(d);
  assertLocationThreatPacks(packs, d.warrensLevelOneQuests, hasWarrensBosses);
  const hasWeald = packs!.includes("weald");
  const hasCove = packs!.includes("cove");
  const ruins = d.defeatedRuinsBossIdentities ?? [];
  if (
    new Set(ruins).size !== ruins.length ||
    ruins.some((id) => !RUINS_BOSS_IDENTITIES.includes(id))
  )
    throw new Error("遗迹 Boss 击败记录无效");
  const pool: string[] = [...imminentThreatPoolForCampaign(level, ruins)];
  const wealdLevelReady = level === 1 || d.wealdHigherBosses === true;
  if (hasWeald && wealdLevelReady) {
    const defeatedWeald = d.defeatedWealdBossIdentities ?? [];
    if (
      new Set(defeatedWeald).size !== defeatedWeald.length ||
      defeatedWeald.some((id) => !WEALD_BOSS_IDENTITIES.includes(id))
    )
      throw new Error("Weald Boss 击败记录无效");
    pool.push(
      ...WEALD_BOSS_IDENTITIES.filter((id) => !defeatedWeald.includes(id)).map(
        (id) => WEALD_BOSS_DESCRIPTION_CARD_ID[id][level]!,
      ),
    );
  }
  if (hasCove) {
    pool.push(...coveBossThreatDescriptionCards(level, d.defeatedCoveBossIdentities ?? []));
  }
  if (hasWarrensBosses) {
    const defeated = d.defeatedWarrensBossIdentities ?? [];
    if (!validWarrensBossDefeats(defeated)) throw new Error("Warrens Boss 击败记录无效");
    if (level === 1) pool.push(...warrensBossThreatDescriptionCards(defeated, d.warrensVvulfI));
    if (level === 2 && d.warrensSwinePrinceII && !defeated.includes("swinePrince"))
      pool.push(SWINE_PRINCE_II_DESCRIPTION_CARD_ID);
    if (level === 2 && d.warrensFleshII && !defeated.includes("flesh"))
      pool.push(FLESH_II_DESCRIPTION_CARD_ID);
    if (level === 2 && d.warrensVvulfII && !defeated.includes("brigandVvulf"))
      pool.push(vvulfIIBossScript.combatEntry.descriptionAbilityCardId);
    if (level === 3 && d.warrensSwinePrinceIII && !defeated.includes("swinePrince"))
      pool.push(SWINE_PRINCE_III_DESCRIPTION_CARD_ID);
    if (level === 3 && d.warrensFleshIII && !defeated.includes("flesh"))
      pool.push(FLESH_III_DESCRIPTION_CARD_ID);
    if (level === 3 && d.warrensVvulfIII && !defeated.includes("brigandVvulf"))
      pool.push(vvulfIIIBossScript.combatEntry.descriptionAbilityCardId);
  }
  return pool;
}
