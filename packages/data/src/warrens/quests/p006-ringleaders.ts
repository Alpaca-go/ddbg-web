import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const ringleadersQuest = {
  id: "quest:warrens:p006",
  name: "Ringleaders",
  level: 2 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "warrens" as const,
  setAsideRoomCardId: "room:warrens:09" as const,
  verifiedRuleRulings: ["Q-WARRENS-00"] as const,
  distribution: roomDistributionSchema.parse({
    questId: "quest:warrens:p006",
    source: "Warrens QUEST FRONT p6; Q-WARRENS-08",
    counts: [
      { kind: "objective", count: 3 },
      { kind: "empty", count: 1 },
      { kind: "dark", count: 1 },
      { kind: "treasure", count: 2 },
      { kind: "trap", count: 1 },
    ],
  }),
} as const;
