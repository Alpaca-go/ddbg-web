import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import { WEALD_QUEST_FRONT } from "./quest-cards";

export const spreadersOfMiasmaQuest = {
  id: "quest:weald:p006",
  name: "Spreaders of Miasma",
  level: 2 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "weald" as const,
  distribution: roomDistributionSchema.parse({
    questId: "quest:weald:p006",
    source: `${WEALD_QUEST_FRONT} p6`,
    counts: [
      { kind: "objective", count: 3 },
      { kind: "empty", count: 1 },
      { kind: "dark", count: 1 },
      { kind: "curio", count: 1 },
      { kind: "lair", count: 1 },
      { kind: "trap", count: 1 },
    ],
  }),
} as const;
