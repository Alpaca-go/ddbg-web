import coveQuestHigherCards from "../../../normalized/extension/cove/higher_quests.json";
import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const theShipwrecksQuest = {
  id: "quest:cove:p014",
  name: "The Shipwrecks",
  level: 3 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "cove" as const,
  setAsideRoomCardId: "room:cove:07" as const,
  coveReturnSetAsideAfterObjective: true as const,
  coveShipwrecks: true as const,
  distribution: roomDistributionSchema.parse(
    coveQuestHigherCards.cards.find((c) => c.id === "quest:cove:p014")!.distribution,
  ),
};
