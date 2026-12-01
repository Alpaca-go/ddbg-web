import { rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameState } from "../../shared/core/command";
import { distance } from "../../shared/battle/battle";
import type { CoveRoomReviewedEffect } from "../../../../data/src/cove/rooms/room-effect-catalog";
import { coveMechanicsActive } from "../mechanics";
import { coveRoomEffectActive, readActiveCoveRoomEffect } from "./room-active-effect";

function seaEffect(
  state: GameState,
): Extract<CoveRoomReviewedEffect, { kind: "seaRites" }> | undefined {
  const e = readActiveCoveRoomEffect(state.dungeon);
  return e?.kind === "seaRites" ? e : undefined;
}

export function snapshotCoveHeroStartAreas(state: GameState): GameState {
  if (!coveMechanicsActive(state)) return state;
  const b = state.battle!;
  const areas = Object.fromEntries(
    b.entities.filter((e) => e.side === "hero").map((e) => [e.id, e.areaId]),
  );
  return { ...state, battle: { ...b, coveHeroStartAreas: areas } };
}

function pushToward(
  areas: GameState["battle"] extends infer B ? (B extends { areas: infer A } ? A : never) : never,
  from: string,
  to: string,
  steps: number,
): string {
  let current = from;
  for (let i = 0; i < steps; i++) {
    const nextDist = distance(areas, current, to);
    if (nextDist === null || nextDist === 0) break;
    const area = areas.find((a) => a.id === current);
    const step = area?.adjacent
      .map((id) => ({ id, d: distance(areas, id, to) }))
      .filter((e) => e.d !== null)
      .sort((a, b) => a.d! - b.d!)[0];
    if (!step || step.d === null || step.d >= nextDist) break;
    current = step.id;
  }
  return current;
}

/** 轮末：D/F 有怪物时，Sea Waters 内英雄被推回 2 步，同区怪物治疗。 */
export function endRoundCoveSeaRites(result: ApplyResult): ApplyResult {
  if (!coveMechanicsActive(result.state) || !coveRoomEffectActive(result.state, "seaRites"))
    return result;
  const effect = seaEffect(result.state);
  if (!effect) return result;
  const b = result.state.battle!;
  const riteOccupied = b.entities.some(
    (e) =>
      e.side === "monster" &&
      !e.dead &&
      b.areas.find((a) => a.id === e.areaId)?.coveRiteOfTheDeep,
  );
  if (!riteOccupied) return result;
  const level = result.state.dungeon?.explorationSetup?.dungeonLevel ?? 1;
  const heal = effect.riteHeal === "perDungeonLevel" ? level : effect.riteHeal;
  const starts = b.coveHeroStartAreas ?? {};
  let entities = b.entities.map((e) => {
    if (e.side === "monster" && !e.dead && b.areas.find((a) => a.id === e.areaId)?.coveSeaWaters)
      return { ...e, wounds: Math.max(0, e.wounds - heal) };
    if (e.side !== "hero" || e.dead) return e;
    const area = b.areas.find((a) => a.id === e.areaId);
    if (!area?.coveSeaWaters) return e;
    const start = starts[e.id];
    if (!start) return e;
    const to = pushToward(b.areas, e.areaId, start, effect.ritePush);
    return to === e.areaId ? e : { ...e, areaId: to };
  });
  return {
    ...result,
    state: { ...result.state, battle: { ...b, entities } },
    events: [
      ...result.events,
      {
        type: "passiveTriggered",
        entityId: "room:cove:08",
        trigger: "coveSeaRites",
        message: `Rite of the Deep：Sea Waters 英雄 Push ${effect.ritePush}；怪物治疗 ${heal}`,
      },
    ],
  };
}