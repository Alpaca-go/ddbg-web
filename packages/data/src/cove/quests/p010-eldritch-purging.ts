import coveQuestHigherCards from "../../../normalized/extension/cove/higher_quests.json";
import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const eldritchPurgingQuest = {
  id: "quest:cove:p010",
  name: "Eldritch Purging",
  level: 2 as const,
  xpKind: "curio" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "cove" as const,
  curioRoomsAlwaysGuarded: true as const,
  coveCurioNegativeEffectsOnly: true as const,
  distribution: roomDistributionSchema.parse(
    coveQuestHigherCards.cards.find((c) => c.id === "quest:cove:p010")!.distribution,
  ),
};
