import warrensQuestCards from "../../../normalized/extension/warrens/quest_cards.json";
import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const disarmThemQuest = {
  id: "quest:warrens:p005",
  name: "Disarm Them",
  level: 1 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "warrens" as const,
  setAsideRoomCardId: "room:warrens:06" as const,
  objectiveMonsterLocation: "warrens" as const,
  distribution: roomDistributionSchema.parse(
    warrensQuestCards.cards.find((c) => c.id === "quest:warrens:p005")!.distribution,
  ),
} as const;
