import type { CampaignLevel } from "../../../../data/src/core/quests/basic-quests";
import type { ContentPackId } from "../../../../data/src/shared/content-packs";
import {
  COVE_BOSS_DESCRIPTION_CARD_ID,
  COVE_BOSS_IDENTITIES,
} from "../../cove/catalog";
import {
  imminentThreatPoolForCampaign,
  RUINS_BOSS_IDENTITIES,
} from "../../core/bosses/threat-description-catalog";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { WEALD_BOSS_DESCRIPTION_CARD_ID, WEALD_BOSS_IDENTITIES } from "../catalog";

const LOCATION_EXPANSION_PACKS: readonly ContentPackId[] = ["weald", "cove"];

function assertLocationThreatPacks(packs: readonly ContentPackId[] | undefined) {
  if (!packs?.includes("core") || new Set(packs).size !== packs.length)
    throw new Error("地点威胁入口须显式核心包且无重复内容包（地点扩展）");
  const expansion = packs.filter((p) => p !== "core");
  if (!expansion.length)
    throw new Error("地点威胁入口须至少启用一个已接通的扩展地点包（Weald 或 Cove）");
  if (expansion.some((p) => !LOCATION_EXPANSION_PACKS.includes(p)))
    throw new Error("地点威胁入口尚未核准 Warrens 等内容包（地点扩展）");
}

export type LocationThreatPoolState = Pick<
  DungeonState,
  | "contentPacks"
  | "defeatedRuinsBossIdentities"
  | "defeatedWealdBossIdentities"
  | "defeatedCoveBossIdentities"
  | "wealdHigherBosses"
>;

/** 已选扩展地点：按战役等级混洗各 Boss 描述卡入池（各地点互不混洗任务规则见村庄抽选；此处为开局迫近威胁池）。 */
export function locationThreatPool(
  d: LocationThreatPoolState,
  level: CampaignLevel,
): readonly string[] {
  const packs = d.contentPacks;
  assertLocationThreatPacks(packs);
  const hasWeald = packs!.includes("weald");
  const hasCove = packs!.includes("cove");
  if (level !== 1 && !d.wealdHigherBosses)
    throw new Error("扩展地点 II／III 级 Boss 描述来源尚未核准接通（W3／R-048）");
  const ruins = d.defeatedRuinsBossIdentities ?? [];
  if (
    new Set(ruins).size !== ruins.length ||
    ruins.some((id) => !RUINS_BOSS_IDENTITIES.includes(id))
  )
    throw new Error("遗迹 Boss 击败记录无效");
  const cards = [...imminentThreatPoolForCampaign(level, ruins)];
  if (hasWeald) {
    const defeated = d.defeatedWealdBossIdentities ?? [];
    if (
      new Set(defeated).size !== defeated.length ||
      defeated.some((id) => !WEALD_BOSS_IDENTITIES.includes(id))
    )
      throw new Error("Weald Boss 击败记录无效");
    cards.push(
      ...WEALD_BOSS_IDENTITIES.filter((id) => !defeated.includes(id)).map(
        (id) => WEALD_BOSS_DESCRIPTION_CARD_ID[id][level]!,
      ),
    );
  }
  if (hasCove) {
    const defeated = d.defeatedCoveBossIdentities ?? [];
    if (
      new Set(defeated).size !== defeated.length ||
      defeated.some((id) => !COVE_BOSS_IDENTITIES.includes(id))
    )
      throw new Error("Cove Boss 击败记录无效");
    for (const identity of COVE_BOSS_IDENTITIES) {
      if (defeated.includes(identity)) continue;
      const cardId = COVE_BOSS_DESCRIPTION_CARD_ID[identity][level];
      if (cardId) cards.push(cardId);
    }
  }
  return cards;
}

/** @deprecated 名称沿用 Weald；语义同 `locationThreatPool`。 */
export const wealdThreatPool = locationThreatPool;