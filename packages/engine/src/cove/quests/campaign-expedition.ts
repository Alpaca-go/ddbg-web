import { COVE_HIGHER_BOSS_ENTRIES } from "../bosses/higher-boss-entries";
import { COVE_APPROVED_ROOM_CARDS } from "../rooms/room-catalog";
import type { basicQuests } from "../../../../data/src/core/quests/basic-quests";
import { sourcesForContentPacks } from "../../shared/core/content-packs";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import type { CoreQuestSources } from "../../shared/dungeon/dungeon-quest-entry";
import { rebuildCoveQuestDecks } from "./quest-sources";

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

export function nextCoveExpeditionDecks(
  d: DungeonState,
  quest: (typeof basicQuests)[number],
  coreSources: CoreQuestSources,
) {
  const level = quest.id === "quest:p019" ? (d.campaignLevel ?? 1) : quest.level;
  if (!d.contentPacks?.includes("cove"))
    throw new Error("地点切换需要已选 Cove 包与完整核准目录（W-02）");
  const decks = rebuildCoveQuestDecks(
    sourcesForContentPacks(coreSources, d.contentPacks),
    level,
    d.contentPacks,
  );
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
