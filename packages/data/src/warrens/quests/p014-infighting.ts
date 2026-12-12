import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const infightingQuest = {
  id: "quest:warrens:p014",
  name: "Infighting",
  level: 3 as const,
  lairMonsterCardId: "monster_medium:warrens:p018",
  xpKind: "lair" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "warrens" as const,
  distribution: roomDistributionSchema.parse({
    questId: "quest:warrens:p014",
    source: "Warrens QUEST FRONT p14",
    counts: [
      { kind: "empty", count: 2 },
      { kind: "treasure", count: 1 },
      { kind: "lair", count: 3 },
      { kind: "trap", count: 2 },
    ],
  }),
} as const;
