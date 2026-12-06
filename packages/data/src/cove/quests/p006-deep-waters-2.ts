import coveQuestHigherCards from "../../../normalized/extension/cove/higher_quests.json";
import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const deepWaters2Quest = {
  id: "quest:cove:p006",
  name: "Deep Waters 2",
  level: 2 as const,
  xpKind: "all" as const,
  roomsPerXp: 2,
  maxRooms: 6,
  expeditionRegion: "cove" as const,
  curioRoomsAlwaysGuarded: true as const,
  distribution: roomDistributionSchema.parse(
    coveQuestHigherCards.cards.find((c) => c.id === "quest:cove:p006")!.distribution,
  ),
};
