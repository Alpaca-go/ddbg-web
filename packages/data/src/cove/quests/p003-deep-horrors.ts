import coveQuestCards from "../../../normalized/extension/cove/quest_cards.json";
import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const deepHorrorsQuest = {
  id: "quest:cove:p003",
  name: "Deep Horrors",
  level: 1 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 1,
  expeditionRegion: "cove" as const,
  coveObjectiveForcedSpawn: "deepHorrorsI" as const,
  distribution: roomDistributionSchema.parse(
    coveQuestCards.cards.find((c) => c.id === "quest:cove:p003")!.distribution,
  ),
};
