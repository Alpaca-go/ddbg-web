import coveQuestHigherCards from "../../../normalized/extension/cove/higher_quests.json";
import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const deepHorrors2Quest = {
  id: "quest:cove:p008",
  name: "Deep Horrors 2",
  level: 2 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 1,
  expeditionRegion: "cove" as const,
  coveObjectiveForcedSpawn: "deepHorrorsII" as const,
  distribution: roomDistributionSchema.parse(
    coveQuestHigherCards.cards.find((c) => c.id === "quest:cove:p008")!.distribution,
  ),
};
