import type { GameState } from "../../shared/core/command";
import { coveMechanicsActive } from "../mechanics";

/** 英雄房间交互公共资格（2 行动类效果用 actionsMin=2）。 */
export function coveHeroInteractProblem(
  state: GameState,
  actorId: string,
  areaPredicate: (areaId: string) => boolean,
  actionsMin = 1,
): string | null {
  const b = state.battle;
  const turn = b?.encounter?.turn;
  const actor = b?.entities.find((e) => e.id === actorId);
  if (!coveMechanicsActive(state)) return "未启用 Cove 房间机制";
  if (
    !b ||
    turn?.type !== "hero" ||
    turn.actorId !== actorId ||
    turn.actions < actionsMin ||
    turn.mustMove ||
    !actor ||
    actor.side !== "hero" ||
    actor.dead ||
    !areaPredicate(actor.areaId) ||
    b.pending ||
    b.shuffleIntents.length ||
    b.shuffleContinuation
  )
    return "需要当前英雄回合、足够行动、位于正确区域且无待选位移";
  return null;
}

export function coveAreaEmptyOfMonsters(state: GameState, areaId: string): boolean {
  return !state.battle!.entities.some(
    (e) => e.side === "monster" && !e.dead && e.areaId === areaId,
  );
}
