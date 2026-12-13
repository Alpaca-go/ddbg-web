import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import wealdQuestCards from "../../../normalized/extension/weald/quest_cards.json";

export const circleOfWitchesQuest = {
  id: "quest:weald:p002",
  name: "Circle of Witches",
  level: 1 as const,
  xpKind: "objective" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "weald" as const,
  setAsideRoomCardId: "room:weald:09" as const,
  questExceptionSpawn: {
    combatCardId: "monster_medium:weald:p015" as const,
    monsterLevel: 2 as const,
    count: 1 as const,
  },
  distribution: roomDistributionSchema.parse(
    wealdQuestCards.cards.find((c) => c.id === "quest:weald:p002")!.distribution,
  ),
} as const;
