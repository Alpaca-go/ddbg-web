import coveQuestCards from "../../../normalized/extension/cove/quest_cards.json";
import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const purifyTheEldritchSignsQuest = {
  id: "quest:cove:p005",
  name: "Purify the Eldritch Signs",
  level: 1 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "cove" as const,
  setAsideRoomCardIds: ["room:cove:01", "room:cove:09"] as const,
  coveReturnSetAsideAfterObjective: true as const,
  distribution: roomDistributionSchema.parse(
    coveQuestCards.cards.find((c) => c.id === "quest:cove:p005")!.distribution,
  ),
};
