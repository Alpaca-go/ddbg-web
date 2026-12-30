import type { BattleState } from "../../shared/battle/battle";
import type { DungeonState } from "../../shared/dungeon/dungeon";

export function isDeepHorrors(questId: string | undefined) {
  return questId === "quest:cove:p003" || questId === "quest:cove:p008";
}

/** 两张战斗面都算。逐个统计阵亡实体，撤退不撤销击杀，未部署的卡不计入。 */
export function recordDeepHorrorsKills(
  d: DungeonState,
  battle: BattleState,
): Partial<DungeonState> {
  if (!isDeepHorrors(d.questDistribution?.questId)) return {};
  const killed = battle.entities.filter(
    (e) =>
      e.side === "monster" &&
      e.dead &&
      (e.monsterCardId === "monster_large:cove:p001" ||
        e.monsterCardId === "monster_large:cove:p002"),
  ).length;
  return killed ? { coveUcaMajorKills: (d.coveUcaMajorKills ?? 0) + killed } : {};
}

/** 印刷 XP：按任务计数，不按清目标房数。 */
export function coveSampleXpFromWounds(woundCount: number, roomsPerXp: number): number {
  return Math.min(3, Math.floor(woundCount / roomsPerXp));
}

export function coveUnitXpFromCount(count: number, roomsPerXp: number): number {
  return Math.min(3, count * roomsPerXp);
}
