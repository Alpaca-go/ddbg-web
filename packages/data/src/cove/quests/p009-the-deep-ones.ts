import coveQuestHigherCards from "../../../normalized/extension/cove/higher_quests.json";
import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const theDeepOnesQuest = {
  id: "quest:cove:p009",
  name: "The Deep Ones",
  level: 2 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "cove" as const,
  setAsideRoomCardIds: ["room:cove:02", "room:cove:05", "room:cove:06", "room:cove:08"] as const,
  coveConsumeSetAsideAfterObjective: true as const,
  coveObjectiveCoveMonstersOnly: true as const,
  distribution: roomDistributionSchema.parse(
    coveQuestHigherCards.cards.find((c) => c.id === "quest:cove:p009")!.distribution,
  ),
};
