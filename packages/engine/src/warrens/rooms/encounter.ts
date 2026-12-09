import type { ApplyResult, GameEvent, GameState } from "../../shared/core/command";
import {
  applyWarrensFoulThroneBattleStart,
  beginMonsterTurnWarrensRottenFood,
  endTurnWarrensRoomEffects,
} from "./room-effects-runtime";

export function applyWarrensRoomBattleStart(state: GameState): ApplyResult {
  return applyWarrensFoulThroneBattleStart(state);
}

export function resolveWarrensRoomTurnEnd(
  state: GameState,
  actorId: string,
  events: readonly GameEvent[],
): { readonly stop: boolean; readonly result: ApplyResult } {
  const ended = endTurnWarrensRoomEffects(state, actorId, events);
  if (ended) return { stop: false, result: ended };
  return { stop: false, result: { state, events } };
}

export function resolveWarrensMonsterTurnStart(result: ApplyResult, actorId: string): ApplyResult {
  const rotten = beginMonsterTurnWarrensRottenFood(result, actorId);
  return rotten ?? result;
}
