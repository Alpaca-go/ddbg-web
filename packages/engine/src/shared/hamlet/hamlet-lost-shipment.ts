import { LOST_SHIPMENT } from "../../../../data/src/core/hamlet/hamlet-event-rules";
import type { ApplyResult, GameState } from "../core/command";
import { rejectBattleCommand } from "../battle/battle";
import { completeHamletEvent, hamletEventCompletionProblem } from "./hamlet-event-deck";

/** 记录下次出征掷骰前由队伍选择取消的补给骰计划。 */
export function applyLostShipment(state: GameState): ApplyResult {
  const d = state.dungeon;
  if (
    !d ||
    state.battle ||
    d.phase !== "inHamlet" ||
    d.hamletReturn?.phase !== "complete" ||
    d.pending ||
    d.hamlet?.active !== LOST_SHIPMENT.id ||
    d.nextQuestLostShipment !== undefined ||
    d.heroes.length !== 4 ||
    new Set(d.heroes.map((h) => h.id)).size !== 4 ||
    d.heroes.some((h) => h.dead) ||
    hamletEventCompletionProblem(d)
  )
    return rejectBattleCommand(state, "Lost Shipment须在完整回村与事件牌池下结算");
  const completed = completeHamletEvent({
    ...state,
    dungeon: { ...d, nextQuestLostShipment: true },
  });
  return {
    ...completed,
    events: [
      {
        type: "dungeonUpdated",
        message: `Lost Shipment：下次任务掷前由队伍取消${LOST_SHIPMENT.cancelledDice}颗常规补给，Radiant自选骰也可取消；建筑奖励照常`,
      },
      ...completed.events,
    ],
  };
}
