import {
  coveBossExpeditionRegion,
  nextCoveExpeditionDecks,
} from "../../cove/quests/campaign-expedition";
import { loadCoveQuestSources } from "../../cove/quests/quest-sources";
import {
  nextWarrensExpeditionDecks,
  warrensBossExpeditionRegion,
} from "../../warrens/quests/campaign-expedition";
import { withWarrensQuestSources } from "../../warrens/quests/quest-sources";
import { withWarrensMonsterSources } from "../../warrens/monsters/monster-sources";
import { WEALD_HIGHER_BOSS_ENTRIES } from "../../weald/bosses/higher-boss-entries";
import {
  readExpeditionRoomRegion,
  expeditionRegionForQuestId,
  type ExpeditionRoomRegion,
} from "../dungeon/expedition-room-catalog";
import coreCurios from "../../../../data/normalized/corebox/curio.json";
import coreRooms from "../../../../data/normalized/corebox/room.json";
import wealdMedium from "../../../../data/normalized/extension/weald/monster_medium.json";
import wealdLarge from "../../../../data/normalized/extension/weald/monster_large.json";
import wealdCurios from "../../../../data/normalized/extension/weald/curio.json";
import { curioFileSchema, wealdCurioFileSchema } from "../../../../data/src/shared/curios/curio";
import { roomFileSchema } from "../../../../data/src/core/rooms/room";
import { basicQuests } from "../../../../data/src/shared/quests/basic-quests";
import { rebuildLocationQuestDecks } from "../quest/location-quest-sources";
import { rebuildCoreQuestDecks } from "../quest/core-quest-decks";
import { WEALD_APPROVED_ROOM_CARDS } from "../../weald/rooms/room-catalog";
import type { CoreQuestSources } from "../dungeon/dungeon-quest-entry";
import type { DungeonState } from "../dungeon/dungeon";

function wealdBossExpeditionRegion(d: DungeonState, questId: string): "weald" | null {
  if (
    !d.bossLocationSources ||
    !d.locationBossThreats ||
    questId !== "quest:p019" ||
    !(
      d.activeBossThreatScriptId === "boss:weald:hag:1" ||
      (d.wealdHigherBosses &&
        WEALD_HIGHER_BOSS_ENTRIES.some((e) => e.scriptId === d.activeBossThreatScriptId)) ||
      (d.shriekerBossBattles && d.activeBossThreatScriptId === "boss:weald:shrieker:1") ||
      (d.activeBossThreatScriptId === "boss:weald:brigandPounder:1" &&
        d.pounderDungeonThreats &&
        d.pounderHamletThreats)
    )
  )
    return null;
  return "weald";
}

/** 通用首领任务随本幕威胁确定地点。只读当前版本和已公开的威胁，不构建牌堆。 */
export function nextBossExpeditionRegion(d: DungeonState, questId: string) {
  if (questId !== "quest:p019") return null;
  return (
    coveBossExpeditionRegion(d, questId) ??
    warrensBossExpeditionRegion(d, questId) ??
    wealdBossExpeditionRegion(d, questId)
  );
}

function expeditionCoreSources(d: DungeonState, region: ExpeditionRoomRegion): CoreQuestSources {
  const core: CoreQuestSources = {
    catalog: {
      ...d.battleCatalog!,
      monsters: d.battleCatalog!.monsters.filter(
        (m) => !m.id.includes(":weald:") && !m.id.includes(":cove:") && !m.id.includes(":warrens:"),
      ),
    },
    monsters: d.monsterPool!.cards,
    curios: curioFileSchema.parse(coreCurios).cards,
    rooms: roomFileSchema.parse(coreRooms).cards,
    resolveCards: d.resolveCards,
    ...(region === "weald" && d.contentPacks?.includes("weald")
      ? {
          weald: {
            medium: wealdMedium,
            large: wealdLarge,
            curios: wealdCurioFileSchema.parse(wealdCurios).cards,
          },
        }
      : {}),
    ...(region === "cove" && d.contentPacks?.includes("cove")
      ? { cove: loadCoveQuestSources() }
      : {}),
  };
  if (!d.contentPacks?.includes("warrens")) return core;
  // 混合战役保留兽窟战斗目录，只有兽窟出征才需要重建其整套地点来源。
  return region === "warrens" ? withWarrensQuestSources(core) : withWarrensMonsterSources(core);
}

/** W-02 / R9–10：地点来源来自随程序交付的数据；不把上一趟活动堆当新地点来源。 */
export function nextExpeditionLocationDecks(d: DungeonState, questId: string) {
  const quest = basicQuests.find((q) => q.id === questId)!;
  const region = nextBossExpeditionRegion(d, questId) ?? expeditionRegionForQuestId(questId);
  const currentRegion = readExpeditionRoomRegion(d);
  if (region === currentRegion && region === "ruins") return null;
  if (!d.battleCatalog || !d.monsterPool) throw new Error("地点切换需要完整目录（W-02）");

  const coreSources = expeditionCoreSources(d, region);

  if (region === "ruins") {
    const decks = rebuildCoreQuestDecks(coreSources);
    const advancedFromWarrens =
      currentRegion === "warrens" && d.warrensLevelOneBosses && d.monsterPool.location === "ruins";
    return {
      battleCatalog: coreSources.catalog,
      roomCards: { cards: coreSources.rooms, deck: null, discard: [], active: null },
      monsterPool: advancedFromWarrens ? d.monsterPool : decks.monsterPool,
      curio: { cards: decks.curios, deck: null, discard: [], active: null },
    } satisfies Partial<DungeonState>;
  }

  if (region === "weald") {
    if (!d.contentPacks?.includes("weald"))
      throw new Error("地点切换需要已选 Weald 包与完整目录（W-02）");
    const decks = rebuildLocationQuestDecks(
      coreSources,
      region,
      questId === "quest:p019" ? (d.campaignLevel ?? 1) : quest.level,
      d.contentPacks,
      questId === "quest:p019" &&
        d.wealdHigherBosses &&
        (d.campaignLevel === 2 || d.campaignLevel === 3)
        ? "weald-higher-v1"
        : ([
              "quest:weald:p006",
              "quest:weald:p007",
              "quest:weald:p008",
              "quest:weald:p009",
              "quest:weald:p010",
              "quest:weald:p011",
              "quest:weald:p012",
              "quest:weald:p013",
              "quest:weald:p014",
            ].includes(questId) &&
              d.wealdHigherQuestOffers === "tasks-v1") ||
            (questId === "quest:weald:p015" && d.wealdHigherQuestOffers)
          ? d.wealdHigherQuestOffers === "tasks-v1"
            ? "weald-tasks-v1"
            : "weald-higher-v1"
          : undefined,
    );
    return {
      battleCatalog: {
        ...coreSources.catalog,
        monsters: [
          ...coreSources.catalog.monsters,
          ...decks.catalog.monsters.filter((m) => m.id.includes(":weald:")),
        ],
      },
      roomCards: { cards: WEALD_APPROVED_ROOM_CARDS, deck: null, discard: [], active: null },
      monsterPool: {
        ...decks.monsterPool,
        ...("monsterDrawScope" in quest ? { monsterDrawScope: quest.monsterDrawScope } : {}),
      },
      curio: { cards: decks.curios, deck: null, discard: [], active: null },
      ...("setAsideRoomCardId" in quest ? { setAsideRoomCardId: quest.setAsideRoomCardId } : {}),
    } satisfies Partial<DungeonState>;
  }

  if (region === "cove") return nextCoveExpeditionDecks(d, quest, coreSources);

  if (region === "warrens") return nextWarrensExpeditionDecks(d, quest, coreSources);

  throw new Error("未知出征地点");
}
