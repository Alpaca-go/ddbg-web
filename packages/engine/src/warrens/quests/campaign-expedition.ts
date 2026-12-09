import { WARRENS_APPROVED_ROOM_CARDS } from "../rooms/room-catalog";
import type { basicQuests } from "../../../../data/src/shared/quests/basic-quests";
import { sourcesForContentPacks } from "../../shared/core/content-packs";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import type { CoreQuestSources } from "../../shared/dungeon/dungeon-quest-entry";
import { rebuildWarrensQuestDecks } from "./quest-sources";

export function nextWarrensExpeditionDecks(
  d: DungeonState,
  quest: (typeof basicQuests)[number],
  coreSources: CoreQuestSources,
) {
  if (!d.contentPacks?.includes("warrens"))
    throw new Error("地点切换需要已选 Warrens 包与完整核准目录（W-02）");
  const decks = rebuildWarrensQuestDecks(
    sourcesForContentPacks(coreSources, d.contentPacks),
    quest.level,
    d.contentPacks,
    true,
  );
  return {
    battleCatalog: decks.catalog,
    roomCards: { cards: WARRENS_APPROVED_ROOM_CARDS, deck: null, discard: [], active: null },
    monsterPool: decks.monsterPool,
    curio: { cards: decks.curios, deck: null, discard: [], active: null },
    ...("setAsideRoomCardId" in quest ? { setAsideRoomCardId: quest.setAsideRoomCardId } : {}),
  } satisfies Partial<DungeonState>;
}
