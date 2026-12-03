import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import theThreatIsReal from "../../../normalized/corebox/the_threat_is_real_distribution.json";

export const theThreatIsRealQuest = {
  id: "quest:p015",
  name: "The Threat is Real III",
  level: 3 as const,
  xpKind: "lair" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "ruins" as const,
  distribution: roomDistributionSchema.parse(theThreatIsReal),
} as const;
