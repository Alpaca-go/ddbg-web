import type { ApplyResult, GameEvent, GameState } from "../../shared/core/command";
import { applyBlightToEntity, readWarrensRoomEffect } from "./room-effect-helpers";
import { readWarrensStygianRule } from "./stygian-room-effects";

export function endTurnTheSewage(
  state: GameState,
  actorId: string,
  events: readonly GameEvent[],
): ApplyResult | null {
  const battle = state.battle!;
  const actor = battle.entities.find((e) => e.id === actorId);
  const area = battle.areas.find((a) => a.id === actor?.areaId);
  const turn = battle.encounter?.turn;
  if (
    actor?.side !== "hero" ||
    actor.dead ||
    !area?.warrensToxicSewage ||
    !turn ||
    !("actorId" in turn) ||
    turn.actorId !== actorId
  )
    return null;
  const effect =
    readWarrensStygianRule(state.dungeon, "toxicSewage") ??
    readWarrensRoomEffect(state, "toxicSewage");
  if (!effect) return null;
  return applyBlightToEntity(
    state,
    actorId,
    effect.blightStacks,
    effect.blightDuration,
    "warrensToxicSewageEndTurn",
    events,
  );
}
