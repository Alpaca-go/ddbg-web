import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import bellyOfTheBeast from "../../../normalized/corebox/belly_of_the_beast_distribution.json";

export const bellyOfTheBeastQuest = {
  id: "quest:p018",
  name: "Belly of the Beast",
  level: 3 as const,
  xpKind: "flat" as const,
  flatXp: 3 as const,
  expeditionRegion: "darkestDungeon" as const,
  bossQuest: true as const,
  distribution: roomDistributionSchema.parse(bellyOfTheBeast),
} as const;
