import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const foulArsenalQuest = {
  id: "quest:warrens:p013",
  name: "Foul Arsenal",
  level: 3 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "warrens" as const,
  setAsideRoomCardId: "room:warrens:06" as const,
  verifiedRuleRulings: ["Q-WARRENS-00"] as const,
  distribution: roomDistributionSchema.parse({
    questId: "quest:warrens:p013",
    source: "Warrens QUEST FRONT p13; Q-WARRENS-17",
    counts: [
      { kind: "objective", count: 3 },
      { kind: "empty", count: 2 },
      { kind: "dark", count: 1 },
      { kind: "treasure", count: 1 },
      { kind: "trap", count: 1 },
    ],
  }),
} as const;
