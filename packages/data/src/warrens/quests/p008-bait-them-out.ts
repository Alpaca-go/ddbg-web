import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const baitThemOutQuest = {
  id: "quest:warrens:p008",
  name: "Bait Them Out",
  level: 2 as const,
  xpKind: "lair" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "warrens" as const,
  startingFood: 3,
  reinforcements: [
    { min: 1, max: 4, count: 2 },
    { min: 5, max: 8, count: 3 },
    { min: 9, max: 10, count: 0 },
  ],
  distribution: roomDistributionSchema.parse({
    questId: "quest:warrens:p008",
    source: "Warrens QUEST FRONT p8",
    counts: [
      { kind: "empty", count: 3 },
      { kind: "curio", count: 1 },
      { kind: "lair", count: 1 },
      { kind: "treasure", count: 1 },
      { kind: "trap", count: 2 },
    ],
  }),
} as const;
