import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const drumsOfDoomQuest = {
  id: "quest:warrens:p015",
  name: "Drums of Doom",
  level: 3 as const,
  lairMonsterCardId: "monster_medium:warrens:p010",
  guardDuration: 4,
  buffDuration: 2,
  buffStacks: 2,
  xpKind: "lair" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "warrens" as const,
  distribution: roomDistributionSchema.parse({
    questId: "quest:warrens:p015",
    source: "Warrens QUEST FRONT p15",
    counts: [
      { kind: "dark", count: 1 },
      { kind: "curio", count: 2 },
      { kind: "lair", count: 3 },
      { kind: "trap", count: 2 },
    ],
  }),
} as const;
