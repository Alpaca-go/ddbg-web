import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import circleOfWitches from "../../../normalized/extension/weald/circle_of_witches_distribution.json";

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
  distribution: roomDistributionSchema.parse(circleOfWitches),
} as const;
