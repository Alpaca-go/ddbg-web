import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import coreQuestCards from "../../../normalized/corebox/quest_cards.json";

export const forwardCampsQuest = {
  id: "quest:p012",
  name: "Forward Camps III",
  level: 3 as const,
  xpKind: "camp" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "ruins" as const,
  distribution: roomDistributionSchema.parse(
    coreQuestCards.cards.find((c) => c.id === "quest:p012")!.distribution,
  ),
} as const;
