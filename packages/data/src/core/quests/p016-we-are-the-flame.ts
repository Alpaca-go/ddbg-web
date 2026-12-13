import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import coreQuestCards from "../../../normalized/corebox/quest_cards.json";

export const weAreTheFlameQuest = {
  id: "quest:p016",
  name: "We Are The Flame",
  level: 3 as const,
  xpKind: "flat" as const,
  flatXp: 3 as const,
  expeditionRegion: "darkestDungeon" as const,
  bossQuest: true as const,
  distribution: roomDistributionSchema.parse(
    coreQuestCards.cards.find((c) => c.id === "quest:p016")!.distribution,
  ),
} as const;
