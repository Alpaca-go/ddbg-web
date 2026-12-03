import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import disinfection from "../../../normalized/extension/weald/disinfection_distribution.json";

export const disinfectionQuest = {
  id: "quest:weald:p003",
  name: "Disinfection",
  level: 1 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "weald" as const,
  setAsideRoomCardId: "room:weald:05" as const,
  startingPotions: 3 as const,
  distribution: roomDistributionSchema.parse(disinfection),
} as const;
