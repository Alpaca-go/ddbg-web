import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import { WEALD_QUEST_FRONT } from "./quest-cards";

export const noOtherWayQuest = {
  id: "quest:weald:p011",
  name: "No Other Way",
  level: 3 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "weald" as const,
  setAsideRoomCardId: "room:weald:05",
  distribution: roomDistributionSchema.parse({
    questId: "quest:weald:p011",
    source: `${WEALD_QUEST_FRONT} p11`,
    counts: [
      { kind: "objective", count: 3 },
      { kind: "dark", count: 2 },
      { kind: "lair", count: 2 },
      { kind: "trap", count: 1 },
    ],
  }),
} as const;
