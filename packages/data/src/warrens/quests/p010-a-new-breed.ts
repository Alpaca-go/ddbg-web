import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const aNewBreedQuest = {
  id: "quest:warrens:p010",
  name: "A New Breed",
  level: 2 as const,
  xpKind: "lair" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "warrens" as const,
  distribution: roomDistributionSchema.parse({
    questId: "quest:warrens:p010",
    source: "Warrens QUEST FRONT p10",
    counts: [
      { kind: "empty", count: 1 },
      { kind: "dark", count: 1 },
      { kind: "curio", count: 1 },
      { kind: "lair", count: 3 },
      { kind: "trap", count: 2 },
    ],
  }),
} as const;
