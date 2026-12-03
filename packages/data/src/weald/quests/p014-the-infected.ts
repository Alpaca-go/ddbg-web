import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import { WEALD_QUEST_FRONT } from "./quest-cards";

export const theInfectedQuest = {
  id: "quest:weald:p014",
  name: "The Infected",
  level: 3 as const,
  xpKind: "lair" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "weald" as const,
  distribution: roomDistributionSchema.parse({
    questId: "quest:weald:p014",
    source: `${WEALD_QUEST_FRONT} p14`,
    counts: [
      { kind: "dark", count: 2 },
      { kind: "curio", count: 1 },
      { kind: "lair", count: 3 },
      { kind: "trap", count: 2 },
    ],
  }),
} as const;
