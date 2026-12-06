import coveQuestHigherCards from "../../../normalized/extension/cove/higher_quests.json";
import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const theDeepOnes2Quest = {
  id: "quest:cove:p013",
  name: "The Deep Ones 2",
  level: 3 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "cove" as const,
  setAsideRoomCardIds: ["room:cove:02", "room:cove:05", "room:cove:06", "room:cove:08"] as const,
  coveConsumeSetAsideAfterObjective: true as const,
  coveObjectiveCoveMonstersOnly: true as const,
  coveObjectiveForcedSpawn: "deepOnes2Squiffy" as const,
  distribution: roomDistributionSchema.parse(
    coveQuestHigherCards.cards.find((c) => c.id === "quest:cove:p013")!.distribution,
  ),
};
