import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import { WEALD_QUEST_FRONT } from "./quest-cards";

export const greatUncleanOnesQuest = {
  id: "quest:weald:p012",
  name: "Great Unclean Ones",
  level: 3 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "weald" as const,
  distribution: roomDistributionSchema.parse({
    questId: "quest:weald:p012",
    source: `${WEALD_QUEST_FRONT} p12`,
    counts: [
      { kind: "objective", count: 3 },
      { kind: "empty", count: 2 },
      { kind: "curio", count: 1 },
      { kind: "treasure", count: 1 },
      { kind: "lair", count: 1 },
    ],
  }),
} as const;
