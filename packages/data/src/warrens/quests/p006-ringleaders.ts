import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const ringleadersQuest = {
  id: "quest:warrens:p006",
  name: "Ringleaders",
  level: 2 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "warrens" as const,
  setAsideRoomCardId: "room:warrens:09" as const,
  objectiveMonsters: {
    skiver: {
      cardId: "monster_medium:warrens:p018",
      instanceId: "monster-deck:warrens:p018",
      level: 3,
      edge: "back",
      stanceSlots: 1,
    },
    carrionEater: { cardId: "monster_large:warrens:p008", level: 2 },
  },
  distribution: roomDistributionSchema.parse({
    questId: "quest:warrens:p006",
    source: "Warrens QUEST FRONT p6",
    counts: [
      { kind: "objective", count: 3 },
      { kind: "empty", count: 1 },
      { kind: "dark", count: 1 },
      { kind: "treasure", count: 2 },
      { kind: "trap", count: 1 },
    ],
  }),
} as const;
