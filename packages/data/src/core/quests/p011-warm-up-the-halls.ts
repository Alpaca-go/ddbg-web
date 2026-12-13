import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import coreQuestCards from "../../../normalized/corebox/quest_cards.json";

export const warmUpTheHallsQuest = {
  id: "quest:p011",
  name: "Warm Up the Halls III",
  level: 3 as const,
  xpKind: "dark" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "ruins" as const,
  distribution: roomDistributionSchema.parse(
    coreQuestCards.cards.find((c) => c.id === "quest:p011")!.distribution,
  ),
} as const;
