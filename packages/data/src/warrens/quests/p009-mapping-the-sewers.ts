import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const mappingTheSewersQuest = {
  id: "quest:warrens:p009",
  name: "Mapping the Sewers",
  level: 2 as const,
  xpKind: "all" as const,
  roomsPerXp: 2,
  maxRooms: 6,
  expeditionRegion: "warrens" as const,
  verifiedRuleRulings: ["Q-WARRENS-00"] as const,
  distribution: roomDistributionSchema.parse({
    questId: "quest:warrens:p009",
    source: "Warrens QUEST FRONT p9",
    counts: [
      { kind: "empty", count: 1 },
      { kind: "dark", count: 1 },
      { kind: "curio", count: 1 },
      { kind: "lair", count: 2 },
      { kind: "treasure", count: 2 },
      { kind: "trap", count: 1 },
    ],
  }),
} as const;
