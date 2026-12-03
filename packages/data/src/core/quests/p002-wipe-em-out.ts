import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import wipe from "../../../normalized/corebox/wipe_em_out_distribution.json";

export const wipeEmOutQuest = {
  id: "quest:p002",
  name: "Wipe ‘Em Out I",
  level: 1 as const,
  xpKind: "lair" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "ruins" as const,
  distribution: roomDistributionSchema.parse(wipe),
} as const;
