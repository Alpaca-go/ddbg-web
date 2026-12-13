import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import wealdQuestCards from "../../../normalized/extension/weald/quest_cards.json";

export const patrolTheWoodsQuest = {
  id: "quest:weald:p005",
  name: "Patrol the Woods",
  level: 1 as const,
  xpKind: "all" as const,
  roomsPerXp: 2,
  maxRooms: 6,
  expeditionRegion: "weald" as const,
  distribution: roomDistributionSchema.parse(
    wealdQuestCards.cards.find((c) => c.id === "quest:weald:p005")!.distribution,
  ),
} as const;
