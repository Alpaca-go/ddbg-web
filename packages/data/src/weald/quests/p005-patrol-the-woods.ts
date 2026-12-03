import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import patrolTheWoods from "../../../normalized/extension/weald/patrol_the_woods_distribution.json";

export const patrolTheWoodsQuest = {
  id: "quest:weald:p005",
  name: "Patrol the Woods",
  level: 1 as const,
  xpKind: "all" as const,
  roomsPerXp: 2,
  maxRooms: 6,
  expeditionRegion: "weald" as const,
  distribution: roomDistributionSchema.parse(patrolTheWoods),
} as const;
