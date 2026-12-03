import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import { WEALD_QUEST_FRONT } from "./quest-cards";

export const houndsOfTheWoodsQuest = {
  id: "quest:weald:p009",
  name: "Hounds of the Woods",
  level: 2 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "weald" as const,
  setAsideRoomCardIds: ["room:weald:01", "room:weald:03", "room:weald:06"] as const,
  distribution: roomDistributionSchema.parse({
    questId: "quest:weald:p009",
    source: `${WEALD_QUEST_FRONT} p9`,
    counts: [
      { kind: "objective", count: 3 },
      { kind: "empty", count: 1 },
      { kind: "dark", count: 2 },
      { kind: "curio", count: 1 },
      { kind: "lair", count: 1 },
    ],
  }),
} as const;
