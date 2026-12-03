import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import breakThem from "../../../normalized/corebox/break_them_distribution.json";

export const breakThemQuest = {
  id: "quest:p009",
  name: "Break Them II",
  level: 2 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "ruins" as const,
  distribution: roomDistributionSchema.parse(breakThem),
} as const;
