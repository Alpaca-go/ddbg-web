import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import { WEALD_QUEST_FRONT } from "./quest-cards";

export const lostSuppliesQuest = {
  id: "quest:weald:p010",
  name: "Lost Supplies",
  level: 2 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "weald" as const,
  distribution: roomDistributionSchema.parse({
    questId: "quest:weald:p010",
    source: `${WEALD_QUEST_FRONT} p10`,
    counts: [
      { kind: "empty", count: 1 },
      { kind: "dark", count: 1 },
      { kind: "treasure", count: 2 },
      { kind: "lair", count: 2 },
      { kind: "trap", count: 2 },
    ],
  }),
} as const;
