import { SUPPLY_RUN } from "../../../../data/src/core/hamlet/hamlet-event-rules";
import type { ApplyResult, GameState } from "../core/command";
import { rejectBattleCommand } from "../battle/battle";
import { completeHamletEvent, hamletEventCompletionProblem } from "./hamlet-event-deck";

/** 记录下次任务的队伍补给骰奖励。 */
export function applySupplyRun(state: GameState): ApplyResult {
  const d = state.dungeon;
  if (
    !d ||
    state.battle ||
    d.phase !== "inHamlet" ||
    d.hamletReturn?.phase !== "complete" ||
    d.pending ||
    d.hamlet?.active !== SUPPLY_RUN.id ||
    d.nextQuestPartyProvisionDice !== undefined ||
    d.heroes.length !== 4 ||
    new Set(d.heroes.map((h) => h.id)).size !== 4 ||
    d.heroes.some((h) => h.dead) ||
    hamletEventCompletionProblem(d)
  )
    return rejectBattleCommand(state, "Supply Run须在完整回村与事件牌池下结算");
  const completed = completeHamletEvent({
    ...state,
    dungeon: { ...d, nextQuestPartyProvisionDice: SUPPLY_RUN.bonusDice },
  });
  return {
    ...completed,
    events: [
      {
        type: "dungeonUpdated",
        message: `Supply Run：下次任务队伍额外掷${SUPPLY_RUN.bonusDice}颗补给骰`,
      },
      ...completed.events,
    ],
  };
}
