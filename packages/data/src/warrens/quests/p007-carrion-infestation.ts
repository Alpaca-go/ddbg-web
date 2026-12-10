import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const carrionInfestationQuest = {
  id: "quest:warrens:p007",
  name: "Carrion Infestation",
  level: 2 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "warrens" as const,
  objectiveMonsters: {
    largeCarrionEaterId: "monster_large:warrens:p008",
    carrionEaterId: "monster_medium:warrens:p013",
    initialCarrionEaterCount: 2,
  },
  distribution: roomDistributionSchema.parse({
    questId: "quest:warrens:p007",
    source: "Warrens QUEST FRONT p7",
    counts: [
      { kind: "objective", count: 3 },
      { kind: "empty", count: 1 },
      { kind: "dark", count: 2 },
      { kind: "trap", count: 2 },
    ],
  }),
} as const;
