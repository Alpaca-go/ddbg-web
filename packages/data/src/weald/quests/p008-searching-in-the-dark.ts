import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import { WEALD_QUEST_FRONT } from "./quest-cards";

export const searchingInTheDarkQuest = {
  id: "quest:weald:p008",
  name: "Searching in the Dark",
  level: 2 as const,
  xpKind: "lair" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "weald" as const,
  distribution: roomDistributionSchema.parse({
    questId: "quest:weald:p008",
    source: `${WEALD_QUEST_FRONT} p8`,
    counts: [{ kind: "lair", count: 3 }],
    randomizeNonObjective: 5,
  }),
} as const;
