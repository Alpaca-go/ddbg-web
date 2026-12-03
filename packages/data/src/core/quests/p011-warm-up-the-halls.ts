import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import warmUpTheHalls from "../../../normalized/corebox/warm_up_the_halls_distribution.json";

export const warmUpTheHallsQuest = {
  id: "quest:p011",
  name: "Warm Up the Halls III",
  level: 3 as const,
  xpKind: "dark" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "ruins" as const,
  distribution: roomDistributionSchema.parse(warmUpTheHalls),
} as const;
