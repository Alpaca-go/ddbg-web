import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import fundraiser from "../../../normalized/corebox/fundraiser_distribution.json";

export const fundraiserQuest = {
  id: "quest:p003",
  name: "Fundraiser I",
  level: 1 as const,
  xpKind: "gold" as const,
  roomsPerXp: 20,
  maxRooms: 2,
  expeditionRegion: "ruins" as const,
  distribution: roomDistributionSchema.parse(fundraiser),
} as const;
