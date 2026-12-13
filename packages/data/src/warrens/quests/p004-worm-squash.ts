import warrensQuestCards from "../../../normalized/extension/warrens/quest_cards.json";
import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const wormSquashQuest = {
  id: "quest:warrens:p004",
  name: "Worm Squash",
  level: 1 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "warrens" as const,
  setAsideRoomCardId: "room:warrens:08" as const,
  objectiveMonster: {
    cardId: "monster_large:warrens:p008",
    instanceId: "monster-deck:warrens:p016",
    level: 2,
    edge: "front",
    stanceSlots: 2,
  } as const,
  distribution: roomDistributionSchema.parse(
    warrensQuestCards.cards.find((c) => c.id === "quest:warrens:p004")!.distribution,
  ),
} as const;
