import { roomDistributionSchema } from "../../shared/quests/dungeon-layout";
import risingThreat from "../../../normalized/corebox/rising_threat_distribution.json";

export const risingThreatQuest = {
  id: "quest:p005",
  name: "Rising Threat I",
  level: 1 as const,
  xpKind: "curio" as const,
  roomsPerXp: 1,
  maxRooms: 3,
  expeditionRegion: "ruins" as const,
  /** R-197 / QUEST p5：Curio 房必有守卫战；守卫生成只抽 1 只 II 级怪。 */
  curioRoomsAlwaysGuarded: true as const,
  curioRoomGuardMonsterLevel: 2 as const,
  distribution: roomDistributionSchema.parse(risingThreat),
} as const;
