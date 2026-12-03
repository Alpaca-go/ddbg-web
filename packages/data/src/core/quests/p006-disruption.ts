import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import disruption from "../../../normalized/corebox/disruption_distribution.json";

export const disruptionQuest = {
  id: "quest:p006",
  name: "Disruption II",
  /** R15 / QUEST p6: pick one of these set-aside rooms on each Objective entry. */
  setAsideRoomCardIds: ["room:ruins:04", "room:ruins:08"] as const,
  level: 2 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "ruins" as const,
  distribution: roomDistributionSchema.parse(disruption),
} as const;
