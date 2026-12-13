import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import coreQuestCards from "../../../normalized/corebox/quest_cards.json";

export const reduceToRubbleQuest = {
  id: "quest:p008",
  name: "Reduce to Rubble II",
  level: 2 as const,
  xpKind: "lair" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "ruins" as const,
  distribution: roomDistributionSchema.parse(
    coreQuestCards.cards.find((c) => c.id === "quest:p008")!.distribution,
  ),
} as const;
