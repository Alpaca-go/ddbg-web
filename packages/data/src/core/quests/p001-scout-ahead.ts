import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import coreQuestCards from "../../../normalized/corebox/quest_cards.json";

export const scoutAheadQuest = {
  id: "quest:p001",
  name: "Scout Ahead I",
  level: 1 as const,
  xpKind: "all" as const,
  roomsPerXp: 2,
  maxRooms: 6,
  expeditionRegion: "ruins" as const,
  distribution: roomDistributionSchema.parse(
    coreQuestCards.cards.find((c) => c.id === "quest:p001")!.distribution,
  ),
} as const;
