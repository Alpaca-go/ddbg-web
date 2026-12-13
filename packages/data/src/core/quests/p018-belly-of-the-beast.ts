import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import coreQuestCards from "../../../normalized/corebox/quest_cards.json";

export const bellyOfTheBeastQuest = {
  id: "quest:p018",
  name: "Belly of the Beast",
  level: 3 as const,
  xpKind: "flat" as const,
  flatXp: 3 as const,
  expeditionRegion: "darkestDungeon" as const,
  bossQuest: true as const,
  distribution: roomDistributionSchema.parse(
    coreQuestCards.cards.find((c) => c.id === "quest:p018")!.distribution,
  ),
} as const;
