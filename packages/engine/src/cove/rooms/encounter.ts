import type { ApplyResult, GameEvent, GameState } from "../../shared/core/command";
import { rejectIfCoveZeroCapacityEndTurn } from "../mechanics";
import { applyCoveCircleOfProtectionOnBattleStart } from "./battle-circle-of-protection";
import { endTurnCoveSharpStones } from "./battle-sharp-stones";
import { endTurnCoveTwinIdols } from "./battle-twin-idols";
import { snapshotCoveHeroStartAreas } from "./battle-sea-rites";

export function applyCoveRoomBattleStart(state: GameState): ApplyResult {
  const circle = applyCoveCircleOfProtectionOnBattleStart(state);
  return { ...circle, state: snapshotCoveHeroStartAreas(circle.state) };
}

export function resolveCoveRoomTurnEnd(
  state: GameState,
  actorId: string,
  events: readonly GameEvent[],
): { readonly stop: boolean; readonly result: ApplyResult } {
  const coveZeroCapacity = rejectIfCoveZeroCapacityEndTurn(state, actorId);
  if (coveZeroCapacity) return { stop: true, result: coveZeroCapacity };
  const sharpStones = endTurnCoveSharpStones(state, actorId, events);
  if (sharpStones) {
    if (
      sharpStones.events.some((e) => e.type === "commandRefused") ||
      ["halted", "finished"].includes(sharpStones.state.battle!.encounter!.turn.type)
    )
      return { stop: true, result: sharpStones };
    state = sharpStones.state;
    events = sharpStones.events;
  }
  const twinIdols = endTurnCoveTwinIdols(state, actorId, events);
  if (twinIdols) {
    if (
      twinIdols.pendingChoice ||
      twinIdols.events.some((e) => e.type === "commandRefused") ||
      ["halted", "finished"].includes(twinIdols.state.battle!.encounter!.turn.type)
    )
      return { stop: true, result: twinIdols };
    state = twinIdols.state;
    events = twinIdols.events;
  }
  return { stop: false, result: { state, events } };
}
