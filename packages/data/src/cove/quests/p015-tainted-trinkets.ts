import coveQuestHigherCards from "../../../normalized/extension/cove/higher_quests.json";
import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const taintedTrinketsQuest = {
  id: "quest:cove:p015",
  name: "Tainted Trinkets",
  level: 3 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "cove" as const,
  setAsideRoomCardIds: ["room:cove:01", "room:cove:05", "room:cove:09"] as const,
  coveTaintedTrinkets: true as const,
  distribution: roomDistributionSchema.parse(
    coveQuestHigherCards.cards.find((c) => c.id === "quest:cove:p015")!.distribution,
  ),
};
