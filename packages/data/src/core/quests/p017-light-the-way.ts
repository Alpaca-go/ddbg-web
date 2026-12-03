import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import lightTheWay from "../../../normalized/corebox/light_the_way_distribution.json";

export const lightTheWayQuest = {
  id: "quest:p017",
  name: "Light the Way",
  level: 3 as const,
  xpKind: "flat" as const,
  flatXp: 3 as const,
  expeditionRegion: "darkestDungeon" as const,
  bossQuest: true as const,
  distribution: roomDistributionSchema.parse(lightTheWay),
} as const;
