import { recoverExperimentDepositMonster } from "./warrens-04-experiment-deposit-battle";
import type { ApplyResult, GameEvent, GameState } from "../../shared/core/command";
import {
  applyWarrensFoulThroneBattleStart,
  endTurnWarrensRoomEffects,
} from "./room-effects-runtime";

export function applyWarrensRoomBattleStart(state: GameState): ApplyResult {
  return applyWarrensFoulThroneBattleStart(state);
}

export function resolveWarrensRoomTurnEnd(
  state: GameState,
  actorId: string,
  events: readonly GameEvent[],
  warrensAuraResolved: boolean,
): { readonly stop: boolean; readonly result: ApplyResult } {
  const ended = warrensAuraResolved ? null : endTurnWarrensRoomEffects(state, actorId, events);
  if (ended)
    return {
      stop:
        !!ended.pendingChoice ||
        ended.events.some((e) => e.type === "commandRefused") ||
        ["halted", "finished"].includes(ended.state.battle?.encounter?.turn.type ?? ""),
      result: ended,
    };
  return { stop: false, result: recoverExperimentDepositMonster({ state, events }, actorId) };
}
