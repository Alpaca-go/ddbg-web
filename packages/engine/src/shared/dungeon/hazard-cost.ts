import type { ExplorationFace } from "../../../../data/src/shared/exploration";

/** 核心规则第 14 页及玩家辅助卡 Exploration。仅计算基础值，不结算被动、光照、饰品或死门。 */
export function explorationHazardBase(
  face: ExplorationFace,
  heroLevel: number,
  dungeonLevel: number,
) {
  return {
    wounds: face === "hunger" ? 2 * heroLevel : face === "rubble" ? dungeonLevel : 0,
    stress: face === "rubble" ? 1 : face === "darkness" ? 2 : 0,
  };
}

/** 探索骰陷阱有独立的命中与暴击伤害，不用于陷阱房。 */
export function explorationTrapBase(dungeonLevel: number) {
  return { hit: 2 * dungeonLevel, critical: 4 * dungeonLevel };
}
