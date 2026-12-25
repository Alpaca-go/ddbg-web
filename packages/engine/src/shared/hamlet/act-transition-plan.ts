import monsterSource from "../../../../data/normalized/corebox/monster_pool.json";
import trinketSource from "../../../../data/normalized/corebox/trinket.json";
import {
  basicQuests,
  CURRENT_WARRENS_LEVEL_ONE_QUESTS,
  CURRENT_WARRENS_LEVEL_THREE_QUESTS,
  CURRENT_WARRENS_LEVEL_TWO_QUESTS,
  formalWarrensLevelOneQuestIds,
  type WarrensLevelOneQuestVersion,
  type WarrensLevelTwoQuestVersion,
  formalWarrensLevelTwoQuestIds,
  questsForCampaignLevel,
} from "../../../../data/src/shared/quests/basic-quests";
import {
  monsterPoolFileSchema,
  ruinsMonsterPool,
} from "../../../../data/src/core/monsters/monster-pool";
import { normalizedTrinketFileSchema } from "../../../../data/src/shared/schema";
import {
  RUINS_BOSS_IDENTITIES,
  imminentThreatPoolForCampaign,
  type RuinsBossIdentity,
} from "../../core/bosses/threat-description-catalog";
import { locationThreatPool } from "../../core/bosses/location-threat-pool";
import type { ContentPackId } from "../../../../data/src/shared/content-packs";
import type { CoveBossIdentity } from "../../cove/catalog";
import { buildCoveHigherLevelAddedMonsters } from "../../cove/monsters/higher-monster-pool";
import type { WealdBossIdentity } from "../../weald/catalog";
import { questIdsForLocationDeck } from "./hamlet-location-quest-draw";
import { buildWealdHigherLevelAddedMonsters } from "../../weald/monsters/higher-monster-pool";
import type { WarrensBossIdentity } from "../../warrens/catalog";
import {
  validWarrensBossDefeats,
  warrensCampaignBossesEnabled,
} from "../../warrens/bosses/boss-act-entry";

const monsters = monsterPoolFileSchema.parse(monsterSource).cards;
const trinkets = normalizedTrinketFileSchema.parse(trinketSource).cards;

/** 仅计算池切换数据，不宣告Boss胜利、不抽牌或写入状态。 */
export function buildRuinsActTransitionPlan(
  fromLevel: 1 | 2,
  defeatedBosses: readonly RuinsBossIdentity[],
  removedQuestIds: readonly string[],
  warrensLevelOneQuests?: WarrensLevelOneQuestVersion,
  warrensLevelTwoQuests?: WarrensLevelTwoQuestVersion,
) {
  if (
    ![1, 2].includes(fromLevel) ||
    defeatedBosses.length !== fromLevel ||
    new Set(defeatedBosses).size !== defeatedBosses.length ||
    defeatedBosses.some((id) => !RUINS_BOSS_IDENTITIES.includes(id))
  )
    throw new Error("升幕计划须有对应数量的不重复Ruins Boss击败记录");
  if (
    new Set(removedQuestIds).size !== removedQuestIds.length ||
    removedQuestIds.some(
      (id) =>
        !basicQuests.some((q) => q.id === id && q.level <= fromLevel && q.id !== "quest:p019"),
    )
  )
    throw new Error("任务移出记录须为当前或先前等级的普通任务");
  const toLevel = (fromLevel + 1) as 2 | 3;
  const retiredQuestIds = [
    ...new Set([
      ...removedQuestIds,
      ...formalWarrensLevelOneQuestIds(warrensLevelOneQuests),
      ...(fromLevel === 2 ? formalWarrensLevelTwoQuestIds(warrensLevelTwoQuests) : []),
      ...basicQuests
        .filter(
          (q) =>
            q.level <= fromLevel &&
            q.id !== "quest:p019" &&
            q.expeditionRegion !== "weald" &&
            q.expeditionRegion !== "cove" &&
            q.expeditionRegion !== "warrens",
        )
        .map((q) => q.id),
    ]),
  ].sort();
  return {
    fromLevel,
    toLevel,
    imminentThreatDescriptionCardIds: [...imminentThreatPoolForCampaign(toLevel, defeatedBosses)],
    retiredQuestIds,
    nextOrdinaryQuestIds: questsForCampaignLevel(toLevel).map((q) => q.id),
    // 不从目录重建旧牌堆：已被威胁永久移出的怪物不能复活。
    retainExistingMonsterInstances: true as const,
    addedMonsterInstances: ruinsMonsterPool(monsters, toLevel).map((m) => ({
      instanceId: m.instanceId,
      cardId: m.cardId,
    })),
    // 这是可用卡目录，不是未持有卡组成的实际抽牌堆。
    eligibleDungeonTrinketCardIds: trinkets.filter((c) => c.level === toLevel).map((c) => c.id),
    nomadOnlyTrinketLevels: Array.from({ length: fromLevel }, (_, i) => i + 1),
    retainHeldTrinkets: true as const,
  };
}

const wealdOrdinaryQuestId = (id: string) =>
  basicQuests.some(
    (q) =>
      q.id === id &&
      q.expeditionRegion === "weald" &&
      !("bossQuest" in q && q.bossQuest) &&
      id !== "quest:p019",
  );

/** W3：Weald 地点战役升幕计划（生产 `tasks-v1` 普通任务栈）；遗迹与 Weald 击败合计计幕。 */
export function buildWealdActTransitionPlan(
  fromLevel: 1 | 2,
  defeatedRuinsBosses: readonly RuinsBossIdentity[],
  defeatedWealdBosses: readonly WealdBossIdentity[],
  removedQuestIds: readonly string[],
) {
  return buildLocationActTransitionPlan(fromLevel, removedQuestIds, {
    contentPacks: ["core", "weald"],
    wealdHigherBosses: true,
    defeatedRuinsBossIdentities: defeatedRuinsBosses,
    defeatedWealdBossIdentities: defeatedWealdBosses,
  });
}

export function buildLocationActTransitionPlan(
  fromLevel: 1 | 2,
  removedQuestIds: readonly string[],
  campaign: {
    readonly contentPacks: readonly ContentPackId[];
    readonly wealdHigherBosses?: true;
    readonly warrensLevelOneQuests?: WarrensLevelOneQuestVersion;
    readonly warrensLevelTwoQuests?: WarrensLevelTwoQuestVersion;
    readonly warrensLevelOneBosses?: true;
    readonly poolLocation?: "ruins" | "weald" | "cove";
    readonly defeatedRuinsBossIdentities: readonly RuinsBossIdentity[];
    readonly defeatedWealdBossIdentities: readonly WealdBossIdentity[];
    readonly defeatedCoveBossIdentities?: readonly CoveBossIdentity[];
    readonly defeatedWarrensBossIdentities?: readonly WarrensBossIdentity[];
  },
) {
  const packs = campaign.contentPacks;
  const hasCove = packs.includes("cove");
  const wealdReady = packs.includes("weald") && campaign.wealdHigherBosses === true;
  const warrens = warrensCampaignBossesEnabled(campaign)
    ? (campaign.defeatedWarrensBossIdentities ?? [])
    : [];
  const total =
    campaign.defeatedRuinsBossIdentities.length +
    (wealdReady ? campaign.defeatedWealdBossIdentities.length : 0) +
    (hasCove ? (campaign.defeatedCoveBossIdentities?.length ?? 0) : 0) +
    warrens.length;
  if (![1, 2].includes(fromLevel) || total !== fromLevel || !validWarrensBossDefeats(warrens))
    throw new Error("升幕计划须有对应幕次的不重复战役 Boss 击败记录");
  if (
    new Set(removedQuestIds).size !== removedQuestIds.length ||
    removedQuestIds.some((id) => {
      const quest = basicQuests.find((q) => q.id === id);
      if (!quest || quest.id === "quest:p019") return true;
      if (quest.level > fromLevel) return true;
      if ("bossQuest" in quest && quest.bossQuest) return true;
      if (quest.expeditionRegion === "weald") return !wealdOrdinaryQuestId(id);
      if (quest.expeditionRegion === "warrens")
        return !questIdsForLocationDeck(
          "warrens",
          quest.level,
          packs,
          undefined,
          campaign.warrensLevelOneQuests,
          campaign.warrensLevelTwoQuests,
        ).includes(quest.id);
      return (
        quest.expeditionRegion !== undefined &&
        quest.expeditionRegion !== "ruins" &&
        quest.expeditionRegion !== "cove"
      );
    })
  )
    throw new Error("任务移出记录须为当前或先前等级的普通任务");
  const toLevel = (fromLevel + 1) as 2 | 3;
  const higherTasks = wealdReady ? ("tasks-v1" as const) : undefined;
  const olderLevels = fromLevel === 1 ? ([1] as const) : ([1, 2] as const);
  const retiredQuestIds = [
    ...new Set([
      ...removedQuestIds,
      ...olderLevels.flatMap((level) => [
        ...questIdsForLocationDeck("weald", level, packs, higherTasks),
        ...questIdsForLocationDeck("cove", level, packs),
        ...questIdsForLocationDeck(
          "warrens",
          level,
          packs,
          undefined,
          campaign.warrensLevelOneQuests,
          campaign.warrensLevelTwoQuests,
        ),
      ]),
      ...basicQuests
        .filter(
          (q) =>
            q.level <= fromLevel &&
            q.id !== "quest:p019" &&
            q.expeditionRegion !== "weald" &&
            q.expeditionRegion !== "cove" &&
            q.expeditionRegion !== "warrens",
        )
        .map((q) => q.id),
    ]),
  ].sort();
  const poolLocation = campaign.poolLocation ?? (hasCove ? "cove" : "weald");
  const higherMonsters =
    poolLocation === "ruins"
      ? ruinsMonsterPool(monsters, toLevel)
      : (poolLocation === "cove"
          ? buildCoveHigherLevelAddedMonsters
          : buildWealdHigherLevelAddedMonsters)({
          contentPacks: packs,
          core: monsters,
          level: toLevel,
        });
  return {
    fromLevel,
    toLevel,
    imminentThreatDescriptionCardIds: [...locationThreatPool(campaign, toLevel)],
    retiredQuestIds,
    nextOrdinaryQuestIds: [
      ...(hasCove || campaign.warrensLevelOneBosses
        ? questIdsForLocationDeck("ruins", toLevel)
        : []),
      ...questIdsForLocationDeck("weald", toLevel, packs, higherTasks),
      ...questIdsForLocationDeck("cove", toLevel, packs),
      ...(packs.includes("warrens")
        ? questIdsForLocationDeck(
            "warrens",
            toLevel,
            packs,
            undefined,
            campaign.warrensLevelOneQuests ?? CURRENT_WARRENS_LEVEL_ONE_QUESTS,
            campaign.warrensLevelTwoQuests ?? CURRENT_WARRENS_LEVEL_TWO_QUESTS,
            CURRENT_WARRENS_LEVEL_THREE_QUESTS,
          )
        : []),
    ],
    retainExistingMonsterInstances: true as const,
    addedMonsterInstances: higherMonsters.map((m) => ({
      instanceId: m.instanceId,
      cardId: m.cardId,
    })),
    eligibleDungeonTrinketCardIds: trinkets.filter((c) => c.level === toLevel).map((c) => c.id),
    nomadOnlyTrinketLevels: Array.from({ length: fromLevel }, (_, i) => i + 1),
    retainHeldTrinkets: true as const,
  };
}
