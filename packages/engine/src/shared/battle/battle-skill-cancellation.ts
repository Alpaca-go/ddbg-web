import type { BattleState } from "./battle";
import type { GameEvent } from "../core/command";
import type { ApplyResult, GameState } from "../core/command";
import {
  endAfterCasualties,
  finishTurn,
  newlyDefeatedIds,
  removeCasualties,
} from "../dungeon/encounter";

export function cancelSkillAfterRoll(
  state: GameState,
  actorId: string,
  health: {
    readonly entities: BattleState["entities"];
    readonly rngCursor: number;
    readonly events: readonly GameEvent[];
  },
  before: BattleState = state.battle!,
): ApplyResult {
  const result: ApplyResult = {
    state: {
      ...state,
      battle: { ...state.battle!, entities: health.entities, rngCursor: health.rngCursor },
    },
    events: health.events,
  };
  if (!state.battle?.encounter) return result;
  const removed = removeCasualties(result, newlyDefeatedIds(before, health.entities));
  return endAfterCasualties(removed) ?? finishTurn(removed.state, actorId, removed.events);
}
