import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import faceTheThreat from "../../../normalized/corebox/face_the_threat_distribution.json";

export const faceTheThreatQuest = {
  id: "quest:p019",
  name: "Face the Threat!",
  level: 3 as const,
  xpKind: "flat" as const,
  flatXp: 3 as const,
  expeditionRegion: "ruins" as const,
  bossQuest: true as const,
  distribution: roomDistributionSchema.parse(faceTheThreat),
} as const;
