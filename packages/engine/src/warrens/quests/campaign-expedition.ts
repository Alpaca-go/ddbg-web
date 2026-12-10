import { WARRENS_APPROVED_ROOM_CARDS } from "../rooms/room-catalog";
import type { basicQuests } from "../../../../data/src/shared/quests/basic-quests";
import { sourcesForContentPacks } from "../../shared/core/content-packs";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import type { CoreQuestSources } from "../../shared/dungeon/dungeon-quest-entry";
import { rebuildWarrensQuestDecks } from "./quest-sources";
import { FLESH_I_DESCRIPTION_ABILITY_CARD_ID, FLESH_I_SCRIPT_ID } from "../bosses/flesh/flesh-i";
import {
  SWINE_PRINCE_I_DESCRIPTION_ABILITY_CARD_ID,
  SWINE_PRINCE_I_SCRIPT_ID,
} from "../bosses/swine-prince/swine-prince-i";
import { FACE_THE_THREAT_QUEST_ID } from "../../core/bosses/quest-bridge";

export function warrensBossExpeditionRegion(d: DungeonState, questId: string): "warrens" | null {
  return d.bossLocationSources &&
    d.locationBossThreats &&
    d.contentPacks?.includes("warrens") &&
    questId === FACE_THE_THREAT_QUEST_ID &&
    d.campaignLevel === 1 &&
    ((d.activeBossThreatScriptId === FLESH_I_SCRIPT_ID &&
      d.imminentThreatDescriptionCardId === FLESH_I_DESCRIPTION_ABILITY_CARD_ID) ||
      (d.activeBossThreatScriptId === SWINE_PRINCE_I_SCRIPT_ID &&
        d.imminentThreatDescriptionCardId === SWINE_PRINCE_I_DESCRIPTION_ABILITY_CARD_ID))
    ? "warrens"
    : null;
}

export function nextWarrensExpeditionDecks(
  d: DungeonState,
  quest: (typeof basicQuests)[number],
  coreSources: CoreQuestSources,
) {
  if (!d.contentPacks?.includes("warrens"))
    throw new Error("地点切换需要已选 Warrens 包与完整核准目录（W-02）");
  const decks = rebuildWarrensQuestDecks(
    sourcesForContentPacks(coreSources, d.contentPacks),
    quest.id === FACE_THE_THREAT_QUEST_ID ? (d.campaignLevel ?? 1) : quest.level,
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
