import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import reduceToRubble from "../../../normalized/corebox/reduce_to_rubble_distribution.json";

export const reduceToRubbleQuest = {
  id: "quest:p008",
  name: "Reduce to Rubble II",
  level: 2 as const,
  xpKind: "lair" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "ruins" as const,
  distribution: roomDistributionSchema.parse(reduceToRubble),
} as const;
