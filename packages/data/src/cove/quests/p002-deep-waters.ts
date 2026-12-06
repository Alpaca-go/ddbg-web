import coveQuestCards from "../../../normalized/extension/cove/quest_cards.json";
import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const deepWatersQuest = {
  id: "quest:cove:p002",
  name: "Deep Waters",
  level: 1 as const,
  xpKind: "all" as const,
  roomsPerXp: 2,
  maxRooms: 6,
  expeditionRegion: "cove" as const,
  curioRoomsAlwaysGuarded: true as const,
  distribution: roomDistributionSchema.parse(
    coveQuestCards.cards.find((c) => c.id === "quest:cove:p002")!.distribution,
  ),
};
