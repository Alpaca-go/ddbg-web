import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import coreQuestCards from "../../../normalized/corebox/quest_cards.json";

export const breakThemQuest = {
  id: "quest:p009",
  name: "Break Them II",
  level: 2 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "ruins" as const,
  distribution: roomDistributionSchema.parse(
    coreQuestCards.cards.find((c) => c.id === "quest:p009")!.distribution,
  ),
} as const;
