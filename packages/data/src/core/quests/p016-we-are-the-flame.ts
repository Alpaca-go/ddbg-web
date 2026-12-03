import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import weAreTheFlame from "../../../normalized/corebox/we_are_the_flame_distribution.json";

export const weAreTheFlameQuest = {
  id: "quest:p016",
  name: "We Are The Flame",
  level: 3 as const,
  xpKind: "flat" as const,
  flatXp: 3 as const,
  expeditionRegion: "darkestDungeon" as const,
  bossQuest: true as const,
  distribution: roomDistributionSchema.parse(weAreTheFlame),
} as const;
