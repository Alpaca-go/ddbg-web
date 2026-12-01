import { UNSETTLING_DARKNESS } from "../../../../data/src/core/hamlet/hamlet-event-rules";
import type { ApplyResult, GameState } from "../core/command";
import { rejectBattleCommand } from "../battle/battle";
import { completeHamletEvent, hamletEventCompletionProblem } from "./hamlet-event";

/** 记录下次出征的起始光照。 */
export function applyUnsettlingDarkness(state: GameState): ApplyResult {
  const d = state.dungeon;
  if (
    !d ||
    state.battle ||
    d.phase !== "inHamlet" ||
    d.hamletReturn?.phase !== "complete" ||
    d.pending ||
    d.hamlet?.active !== UNSETTLING_DARKNESS.id ||
    d.heroes.length !== 4 ||
    d.heroes.some((hero) => hero.dead) ||
    hamletEventCompletionProblem(d)
  )
    return rejectBattleCommand(state, "Unsettling Darkness须在完整回村与事件牌池下结算（R32）");
  const completed = completeHamletEvent({
    ...state,
    dungeon: { ...d, nextQuestStartingLight: UNSETTLING_DARKNESS.startingLight },
  });
  return {
    ...completed,
    events: [
      {
        type: "dungeonUpdated",
        message: "Unsettling Darkness：下次出征起始光照为4（卡面p4、R-048）",
      },
      ...completed.events,
    ],
  };
}
