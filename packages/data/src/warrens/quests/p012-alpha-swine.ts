import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const alphaSwineQuest = {
  id: "quest:warrens:p012",
  name: "Alpha Swine",
  level: 3 as const,
  xpKind: "lair" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "warrens" as const,
  verifiedRuleRulings: ["Q-WARRENS-00"] as const,
  distribution: roomDistributionSchema.parse({
    questId: "quest:warrens:p012",
    source: "Warrens QUEST FRONT p12; Q-WARRENS-16",
    counts: [
      { kind: "dark", count: 2 },
      { kind: "curio", count: 1 },
      { kind: "lair", count: 3 },
      { kind: "trap", count: 2 },
    ],
  }),
} as const;
