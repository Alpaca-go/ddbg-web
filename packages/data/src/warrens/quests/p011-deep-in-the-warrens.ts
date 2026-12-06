import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const deepInTheWarrensQuest = {
  id: "quest:warrens:p011",
  name: "Deep in the Warrens",
  level: 3 as const,
  xpKind: "all" as const,
  roomsPerXp: 2,
  maxRooms: 6,
  expeditionRegion: "warrens" as const,
  verifiedRuleRulings: ["Q-WARRENS-00"] as const,
  distribution: roomDistributionSchema.parse({
    questId: "quest:warrens:p011",
    source: "Warrens QUEST FRONT p11; Q-WARRENS-14",
    counts: [
      { kind: "curio", count: 2 },
      { kind: "objective", count: 2 },
      { kind: "lair", count: 2 },
      { kind: "trap", count: 2 },
    ],
  }),
} as const;
