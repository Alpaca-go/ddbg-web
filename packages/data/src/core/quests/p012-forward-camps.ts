import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import forwardCamps from "../../../normalized/corebox/forward_camps_distribution.json";

export const forwardCampsQuest = {
  id: "quest:p012",
  name: "Forward Camps III",
  level: 3 as const,
  xpKind: "camp" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "ruins" as const,
  distribution: roomDistributionSchema.parse(forwardCamps),
} as const;
