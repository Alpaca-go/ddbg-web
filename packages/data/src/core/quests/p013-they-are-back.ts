import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import theyAreBack from "../../../normalized/corebox/they_are_back_distribution.json";

export const theyAreBackQuest = {
  id: "quest:p013",
  name: "They Are Back III",
  level: 3 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "ruins" as const,
  distribution: roomDistributionSchema.parse(theyAreBack),
} as const;
