import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import { WEALD_QUEST_FRONT } from "./quest-cards";

export const finalSwipeQuest = {
  id: "quest:weald:p013",
  name: "Final Swipe",
  level: 3 as const,
  xpKind: "all" as const,
  roomsPerXp: 2,
  maxRooms: 6,
  expeditionRegion: "weald" as const,
  distribution: roomDistributionSchema.parse({
    questId: "quest:weald:p013",
    source: `${WEALD_QUEST_FRONT} p13`,
    counts: [
      { kind: "dark", count: 1 },
      { kind: "curio", count: 2 },
      { kind: "treasure", count: 2 },
      { kind: "lair", count: 2 },
      { kind: "trap", count: 1 },
    ],
  }),
} as const;
