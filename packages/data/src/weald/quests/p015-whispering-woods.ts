import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import { WEALD_QUEST_FRONT } from "./quest-cards";

export const whisperingWoodsQuest = {
  id: "quest:weald:p015",
  name: "Whispering Woods",
  level: 3 as const,
  xpKind: "lair" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "weald" as const,
  distribution: roomDistributionSchema.parse({
    questId: "quest:weald:p015",
    source: `${WEALD_QUEST_FRONT} p15`,
    counts: [
      { kind: "empty", count: 1 },
      { kind: "dark", count: 1 },
      { kind: "curio", count: 1 },
      { kind: "treasure", count: 1 },
      { kind: "lair", count: 3 },
      { kind: "trap", count: 1 },
    ],
  }),
} as const;
