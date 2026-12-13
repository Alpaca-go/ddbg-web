import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import wealdQuestCards from "../../../normalized/extension/weald/quest_cards.json";

export const purgeTheWoodsQuest = {
  id: "quest:weald:p004",
  name: "Purge the Woods",
  level: 1 as const,
  xpKind: "lair" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "weald" as const,
  /** 出征怪物池 `monsterDrawScope: wealdLocalOnly`（仅 14 张当地实例可抽）。 */
  monsterDrawScope: "wealdLocalOnly" as const,
  distribution: roomDistributionSchema.parse(
    wealdQuestCards.cards.find((c) => c.id === "quest:weald:p004")!.distribution,
  ),
} as const;
