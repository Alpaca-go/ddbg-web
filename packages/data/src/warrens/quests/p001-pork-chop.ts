import warrensQuestCards from "../../../normalized/extension/warrens/quest_cards.json";
import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const porkChopQuest = {
  id: "quest:warrens:p001",
  name: "Pork Chop",
  level: 1 as const,
  xpKind: "lair" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "warrens" as const,
  distribution: roomDistributionSchema.parse(
    warrensQuestCards.cards.find((c) => c.id === "quest:warrens:p001")!.distribution,
  ),
} as const;
