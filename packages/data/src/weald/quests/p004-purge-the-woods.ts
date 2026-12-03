import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import purgeTheWoods from "../../../normalized/extension/weald/purge_the_woods_distribution.json";

export const purgeTheWoodsQuest = {
  id: "quest:weald:p004",
  name: "Purge the Woods",
  level: 1 as const,
  xpKind: "lair" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "weald" as const,
  /** R-248：出征怪物池 `monsterDrawScope: wealdLocalOnly`（仅 14 张当地实例可抽）。 */
  monsterDrawScope: "wealdLocalOnly" as const,
  distribution: roomDistributionSchema.parse(purgeTheWoods),
} as const;
