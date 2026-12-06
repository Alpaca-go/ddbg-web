import exploreTheSewers from "../../../normalized/extension/warrens/explore_the_sewers_distribution.json";
import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";

export const exploreTheSewersQuest = {
  id: "quest:warrens:p002",
  name: "Explore the Sewers",
  level: 1 as const,
  xpKind: "all" as const,
  roomsPerXp: 2,
  maxRooms: 6,
  expeditionRegion: "warrens" as const,
  distribution: roomDistributionSchema.parse(exploreTheSewers),
} as const;
