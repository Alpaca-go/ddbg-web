import { applyHeroTeleporterMoveStress } from "../../core/rooms/darkest-06-teleporters-battle";
import type { ApplyResult, GameEvent, GameState } from "../core/command";
import { runPackAfterHeroEnteredAreas } from "../core/pack-hooks";

export function applyHeroAreaEntryEffects(
  state: GameState,
  heroId: string,
  path: readonly string[],
  events: readonly GameEvent[],
): ApplyResult {
  const moved = applyHeroTeleporterMoveStress(state, heroId, path, events);
  if (!path.length || moved.events.some((event) => event.type === "commandRefused")) return moved;
  const turn = moved.state.battle?.encounter?.turn.type;
  if (turn === "finished" || turn === "halted") return moved;
  return runPackAfterHeroEnteredAreas(moved, heroId, path);
}
