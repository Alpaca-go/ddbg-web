import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const drumsOfDoomQuest = {
  id: "quest:warrens:p015",
  name: "Drums of Doom",
  level: 3 as const,
  xpKind: "lair" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "warrens" as const,
  verifiedRuleRulings: ["Q-WARRENS-00"] as const,
  distribution: roomDistributionSchema.parse({
    questId: "quest:warrens:p015",
    source: "Warrens QUEST FRONT p15; Q-WARRENS-20",
    counts: [
      { kind: "dark", count: 1 },
      { kind: "curio", count: 1 },
      { kind: "empty", count: 1 },
      { kind: "lair", count: 2 },
      { kind: "trap", count: 3 },
    ],
  }),
} as const;
