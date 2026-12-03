import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import scout from "../../../normalized/corebox/scout_ahead_distribution.json";

export const scoutAheadQuest = {
  id: "quest:p001",
  name: "Scout Ahead I",
  level: 1 as const,
  xpKind: "all" as const,
  roomsPerXp: 2,
  maxRooms: 6,
  expeditionRegion: "ruins" as const,
  distribution: roomDistributionSchema.parse(scout),
} as const;
