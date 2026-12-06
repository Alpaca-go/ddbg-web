import wormSquash from "../../../normalized/extension/warrens/worm_squash_distribution.json";
import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const wormSquashQuest = {
  id: "quest:warrens:p004",
  name: "Worm Squash",
  level: 1 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "warrens" as const,
  setAsideRoomCardId: "room:warrens:08" as const,
  distribution: roomDistributionSchema.parse(wormSquash),
} as const;
