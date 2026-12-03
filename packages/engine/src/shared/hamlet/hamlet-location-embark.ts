import { COVE_HIGHER_BOSS_ENTRIES } from "../../cove/bosses/higher-boss-entries";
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
import coveCurios from "../../../../data/normalized/extension/cove/curio.json";
import coveRooms from "../../../../data/normalized/extension/cove/room.json";
import coveMedium from "../../../../data/normalized/extension/cove/monster_medium.json";
import {
  curioFileSchema,
  wealdCurioFileSchema,
  coveCurioFileSchema,
} from "../../../../data/src/core/curios/curio";
import { coveRoomFileSchema } from "../../../../data/src/cove/rooms/room";
import { normalizedMonsterMediumFileSchema } from "../../../../data/src/shared/schema";
import { COVE_MONSTER_CATALOG_EXCLUSIONS } from "../../../../data/src/cove/monsters/excluded-monsters";
import { roomFileSchema } from "../../../../data/src/core/rooms/room";
import { basicQuests } from "../../../../data/src/core/quests/basic-quests";
import { rebuildLocationQuestDecks } from "../quest/location-quest-sources";
import { rebuildCoreQuestDecks } from "../quest/core-quest-decks";
import { WEALD_APPROVED_ROOM_CARDS } from "../../weald/rooms/room-catalog";
import { COVE_APPROVED_ROOM_CARDS } from "../../cove/rooms/room-catalog";
import type { CoreQuestSources } from "../dungeon/dungeon-quest-entry";
import type { DungeonState } from "../dungeon/dungeon";

export function coveBossExpeditionRegion(d: DungeonState, questId: string): "cove" | null {
  if (
    !d.bossLocationSources ||
    !d.locationBossThreats ||
    questId !== "quest:p019" ||
    !d.contentPacks?.includes("cove") ||
    !(
      d.activeBossThreatScriptId === "boss:cove:siren:1" ||
      d.activeBossThreatScriptId === "boss:cove:shambler:1" ||
      d.activeBossThreatScriptId === "boss:cove:drowned-crew:1" ||
      COVE_HIGHER_BOSS_ENTRIES.some((e) => e.scriptId === d.activeBossThreatScriptId)
    )
  )
    return null;
  return "cove";
}

function wealdBossExpeditionRegion(d: DungeonState, questId: string): ExpeditionRoomRegion | null {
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

function expeditionCoreSources(d: DungeonState): CoreQuestSources {
  const coveRoomFile = coveRoomFileSchema.parse(coveRooms);
  const coveMediumFile = normalizedMonsterMediumFileSchema.parse(coveMedium);
  return {
    catalog: {
      ...d.battleCatalog!,
      monsters: d.battleCatalog!.monsters.filter(
        (m) => !m.id.includes(":weald:") && !m.id.includes(":cove:"),
      ),
    },
    monsters: d.monsterPool!.cards,
    curios: curioFileSchema.parse(coreCurios).cards,
    rooms: roomFileSchema.parse(coreRooms).cards,
    resolveCards: d.resolveCards,
    ...(d.contentPacks?.includes("weald")
      ? {
          weald: {
            medium: wealdMedium,
            large: wealdLarge,
            curios: wealdCurioFileSchema.parse(wealdCurios).cards,
          },
        }
      : {}),
    ...(d.contentPacks?.includes("cove")
      ? {
          cove: {
            curios: coveCurioFileSchema.parse(coveCurios).cards,
            rooms: coveRoomFile.cards.filter((card) => !card.boss),
            bossRoomSources: coveRoomFile.cards.filter((card) => card.boss),
            monsters: {
              medium: coveMediumFile.cards,
              large: [],
              excludedSources: COVE_MONSTER_CATALOG_EXCLUSIONS,
            },
          },
        }
      : {}),
  };
}

/** W-02 / R9–10：地点来源来自随程序交付的数据；不把上一趟活动堆当新地点来源。 */
export function nextExpeditionLocationDecks(d: DungeonState, questId: string) {
  const quest = basicQuests.find((q) => q.id === questId)!;
  const region =
    coveBossExpeditionRegion(d, questId) ??
    wealdBossExpeditionRegion(d, questId) ??
    expeditionRegionForQuestId(questId);
  const currentRegion = readExpeditionRoomRegion(d);
  if (region === currentRegion && region === "ruins") return null;
  if (!d.battleCatalog || !d.monsterPool) throw new Error("地点切换需要完整目录（W-02）");

  const coreSources = expeditionCoreSources(d);

  if (region === "ruins") {
    const decks = rebuildCoreQuestDecks(coreSources);
    return {
      battleCatalog: coreSources.catalog,
      roomCards: { cards: coreSources.rooms, deck: null, discard: [], active: null },
      monsterPool: decks.monsterPool,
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

  if (region === "cove") {
    if (!d.contentPacks?.includes("cove"))
      throw new Error("地点切换需要已选 Cove 包与完整核准目录（W-02）");
    const level = questId === "quest:p019" ? (d.campaignLevel ?? 1) : quest.level;
    const decks = rebuildLocationQuestDecks(coreSources, "cove", level, d.contentPacks);
    return {
      battleCatalog: {
        ...coreSources.catalog,
        monsters: [
          ...coreSources.catalog.monsters,
          ...decks.catalog.monsters.filter((m) => m.id.includes(":cove:")),
        ],
      },
      roomCards: { cards: COVE_APPROVED_ROOM_CARDS, deck: null, discard: [], active: null },
      monsterPool: decks.monsterPool,
      curio: { cards: decks.curios, deck: null, discard: [], active: null },
      ...("setAsideRoomCardId" in quest ? { setAsideRoomCardId: quest.setAsideRoomCardId } : {}),
    } satisfies Partial<DungeonState>;
  }

  throw new Error("未知出征地点");
}
