import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import { WEALD_QUEST_FRONT } from "./quest-cards";

export const lostTreasuresQuest = {
  id: "quest:weald:p007",
  name: "Lost Treasures",
  level: 2 as const,
  xpKind: "treasure" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "weald" as const,
  distribution: roomDistributionSchema.parse({
    questId: "quest:weald:p007",
    source: `${WEALD_QUEST_FRONT} p7`,
    counts: [
      { kind: "dark", count: 2 },
      { kind: "treasure", count: 3 },
      { kind: "lair", count: 1 },
      { kind: "trap", count: 2 },
    ],
  }),
} as const;
