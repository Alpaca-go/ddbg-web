import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import clearThePath from "../../../normalized/corebox/clear_the_path_distribution.json";

export const clearThePathQuest = {
  id: "quest:p007",
  name: "Clear the Path II",
  level: 2 as const,
  xpKind: "all" as const,
  roomsPerXp: 2,
  maxRooms: 6,
  expeditionRegion: "ruins" as const,
  distribution: roomDistributionSchema.parse(clearThePath),
} as const;
