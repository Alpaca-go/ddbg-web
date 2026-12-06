import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const carrionInfestationQuest = {
  id: "quest:warrens:p007",
  name: "Carrion Infestation",
  level: 2 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "warrens" as const,
  verifiedRuleRulings: ["Q-WARRENS-00"] as const,
  distribution: roomDistributionSchema.parse({
    questId: "quest:warrens:p007",
    source: "Warrens QUEST FRONT p7; Q-WARRENS-10",
    counts: [
      { kind: "objective", count: 3 },
      { kind: "curio", count: 1 },
      { kind: "dark", count: 2 },
      { kind: "trap", count: 2 },
    ],
  }),
} as const;
