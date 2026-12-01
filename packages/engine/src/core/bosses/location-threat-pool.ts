import type { CampaignLevel } from "../../../../data/src/core/quests/basic-quests";
import type { ContentPackId } from "../../../../data/src/shared/content-packs";
import { coveBossThreatDescriptionCards } from "../../cove/bosses/threat-pool-cards";
import {
  imminentThreatPoolForCampaign,
  RUINS_BOSS_IDENTITIES,
  type RuinsBossIdentity,
} from "./threat-description-catalog";
import {
  WEALD_BOSS_DESCRIPTION_CARD_ID,
  WEALD_BOSS_IDENTITIES,
  type WealdBossIdentity,
} from "../../weald/catalog";

const ENABLED_LOCATION_PACKS: readonly ContentPackId[] = ["core", "weald", "cove"];

export type LocationThreatPoolContext = {
  readonly contentPacks?: readonly ContentPackId[];
  readonly defeatedRuinsBossIdentities?: readonly RuinsBossIdentity[];
  readonly defeatedWealdBossIdentities?: readonly WealdBossIdentity[];
  readonly defeatedCoveBossIdentities?: readonly import("../../cove/catalog").CoveBossIdentity[];
  readonly wealdHigherBosses?: true;
  readonly coveHigherBosses?: true;
};

/** W3：按战役等级混洗所有已启用地点的 Boss 描述卡；未选 Cove 时行为与核心＋Weald 一致。 */
export function locationThreatPool(
  d: LocationThreatPoolContext,
  level: CampaignLevel,
): readonly string[] {
  const packs = d.contentPacks;
  if (!packs?.includes("core") || new Set(packs).size !== packs.length)
    throw new Error("地点威胁入口需要显式核心包且内容包不能重复（W3／R-048）");
  if (packs.some((p) => !ENABLED_LOCATION_PACKS.includes(p)))
    throw new Error("地点威胁入口当前仅支持核心＋Weald／Cove；其它地点来源尚未核准接通（W3／R-048）");
  const hasWeald = packs.includes("weald");
  const hasCove = packs.includes("cove");
  if (!hasWeald && !hasCove)
    throw new Error("地点威胁入口当前仅支持显式核心＋Weald；其它地点来源尚未核准接通（W3／R-048）");
  if (level !== 1) {
    if (hasWeald && !d.wealdHigherBosses)
      throw new Error("Weald II／III 级 Boss 描述来源尚未核准接通（W3／R-048）");
    if (hasCove && !d.coveHigherBosses)
      throw new Error("Cove II／III 级 Boss 描述来源尚未核准接通（W3／R-048）");
  }
  const ruins = d.defeatedRuinsBossIdentities ?? [];
  if (
    new Set(ruins).size !== ruins.length ||
    ruins.some((id) => !RUINS_BOSS_IDENTITIES.includes(id))
  )
    throw new Error("遗迹 Boss 击败记录无效");
  const pool: string[] = [...imminentThreatPoolForCampaign(level, ruins)];
  if (hasWeald) {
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
  return pool;
}