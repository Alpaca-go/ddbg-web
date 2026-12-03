import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import creepingDarkness from "../../../normalized/corebox/creeping_darkness_distribution.json";

export const creepingDarknessQuest = {
  id: "quest:p014",
  name: "Creeping Darkness III",
  level: 3 as const,
  xpKind: "all" as const,
  roomsPerXp: 2,
  maxRooms: 6,
  expeditionRegion: "ruins" as const,
  distribution: roomDistributionSchema.parse(creepingDarkness),
} as const;
