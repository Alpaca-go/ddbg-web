import { fleshIIIContent } from "../../../../data/src/warrens/bosses/flesh/flesh-higher";
import { readEffectiveBossThreatScriptId } from "../../core/bosses/threat-campaign";
import { FLESH_III_SCRIPT_ID } from "../bosses/flesh/flesh-higher";
import { WARRENS_APPROVED_ROOM_CARDS } from "../rooms/room-catalog";
import type { basicQuests } from "../../../../data/src/shared/quests/basic-quests";
import { sourcesForContentPacks } from "../../shared/core/content-packs";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import type { CoreQuestSources } from "../../shared/dungeon/dungeon-quest-entry";
import { rebuildWarrensQuestDecks } from "./quest-sources";
import { warrensBossActEntry } from "../bosses/boss-act-entry";
import { FACE_THE_THREAT_QUEST_ID } from "../../core/bosses/quest-bridge";

export function warrensBossExpeditionRegion(d: DungeonState, questId: string): "warrens" | null {
  const entry =
    d.campaignLevel && d.activeBossThreatScriptId
      ? warrensBossActEntry(d.activeBossThreatScriptId, d.campaignLevel)
      : undefined;
  return d.bossLocationSources &&
    d.locationBossThreats &&
    d.contentPacks?.includes("warrens") &&
    (d.campaignLevel === 1 ||
      (d.campaignLevel === 2 && (d.warrensSwinePrinceII || d.warrensFleshII || d.warrensVvulfII)) ||
      (d.campaignLevel === 3 &&
        (d.warrensSwinePrinceIII || d.warrensFleshIII || d.warrensVvulfIII))) &&
    questId === FACE_THE_THREAT_QUEST_ID &&
    entry &&
    d.imminentThreatDescriptionCardId === entry.description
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
    monsterPool: {
      ...decks.monsterPool,
      ...(d.campaignLevel === 3 &&
      d.warrensFleshIII &&
      readEffectiveBossThreatScriptId(d) === FLESH_III_SCRIPT_ID &&
      fleshIIIContent.abilities.threats.dungeon.excludeLevelOneLarge
        ? { warrensExcludeLevelOneLarge: true as const }
        : {}),
    },
    curio: { cards: decks.curios, deck: null, discard: [], active: null },
    ...("setAsideRoomCardId" in quest ? { setAsideRoomCardId: quest.setAsideRoomCardId } : {}),
  } satisfies Partial<DungeonState>;
}
