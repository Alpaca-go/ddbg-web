import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import coreQuestCards from "../../../normalized/corebox/quest_cards.json";

export const fundraiserQuest = {
  id: "quest:p003",
  name: "Fundraiser I",
  level: 1 as const,
  xpKind: "gold" as const,
  roomsPerXp: 20,
  maxRooms: 2,
  expeditionRegion: "ruins" as const,
  distribution: roomDistributionSchema.parse(
    coreQuestCards.cards.find((c) => c.id === "quest:p003")!.distribution,
  ),
} as const;
