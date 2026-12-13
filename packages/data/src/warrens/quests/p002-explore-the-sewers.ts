import warrensQuestCards from "../../../normalized/extension/warrens/quest_cards.json";
import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const exploreTheSewersQuest = {
  id: "quest:warrens:p002",
  name: "Explore the Sewers",
  level: 1 as const,
  xpKind: "all" as const,
  roomsPerXp: 2,
  maxRooms: 6,
  expeditionRegion: "warrens" as const,
  distribution: roomDistributionSchema.parse(
    warrensQuestCards.cards.find((c) => c.id === "quest:warrens:p002")!.distribution,
  ),
} as const;
