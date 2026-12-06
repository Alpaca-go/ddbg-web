import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const baitThemOutQuest = {
  id: "quest:warrens:p008",
  name: "Bait Them Out",
  level: 2 as const,
  xpKind: "lair" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "warrens" as const,
  verifiedRuleRulings: ["Q-WARRENS-00"] as const,
  distribution: roomDistributionSchema.parse({
    questId: "quest:warrens:p008",
    source: "Warrens QUEST FRONT p8; Q-WARRENS-12",
    counts: [
      { kind: "empty", count: 3 },
      { kind: "curio", count: 1 },
      { kind: "lair", count: 1 },
      { kind: "treasure", count: 1 },
      { kind: "trap", count: 2 },
    ],
  }),
} as const;
