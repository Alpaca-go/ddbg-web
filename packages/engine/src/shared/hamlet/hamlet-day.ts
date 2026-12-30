import type { ApplyResult, GameState } from "../core/command";
import type { DungeonState } from "../dungeon/dungeon";
import { applyBossThreatCreepingSicknessEndOfHamletDay } from "../../core/bosses/threat-hamlet";

/** 四英雄实际行动完成才减一天允许Zealous Speech立即结束当天。 */
export function finishHamletAction(
  d: DungeonState,
  actorId: string,
  endDay: boolean,
): DungeonState {
  const h = d.hamlet!,
    actedHeroes = [...(h.actedHeroes ?? []), actorId];
  if (!endDay && actedHeroes.length < h.heroOrder.length)
    return { ...d, hamlet: { ...h, actedHeroes } };
  const remainingDays = (h.remainingDays ?? h.preparationDays!) - 1;
  return {
    ...d,
    hamlet: {
      ...h,
      remainingDays,
      phase: remainingDays ? "awaitingCaretaker" : "preparationComplete",
      day: remainingDays ? h.day + 1 : h.day,
      caretaker: null,
      blockedBuildings: h.weekBlockedBuildings ?? [],
      visitedBuildings: d.warrensGameplayRules ? (h.visitedBuildings ?? []) : [],
      actedHeroes: [],
      heroOrder: [],
    },
  };
}

/** 从所有村庄命令的同一日末边界结算威胁，包括建筑待选、技能和死亡。 */
export function settleWarrensHamletDay(before: GameState, result: ApplyResult): ApplyResult {
  const d = result.state.dungeon;
  const hamlet = d?.hamlet;
  if (
    !d?.warrensGameplayRules ||
    !hamlet ||
    before.dungeon?.hamlet?.phase !== "heroActions" ||
    (hamlet.phase !== "awaitingCaretaker" && hamlet.phase !== "preparationComplete")
  )
    return result;
  const settled = applyBossThreatCreepingSicknessEndOfHamletDay(result.state);
  const next = settled.state.dungeon!;
  return {
    ...result,
    state: {
      ...settled.state,
      dungeon: { ...next, hamlet: { ...next.hamlet!, visitedBuildings: [] } },
    },
    events: [...result.events, ...settled.events],
  };
}
