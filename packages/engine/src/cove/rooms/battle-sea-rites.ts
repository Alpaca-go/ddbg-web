import type { ApplyResult, GameEvent, GameState } from "../../shared/core/command";
import type { BattleEntity } from "../../shared/battle/battle";
import { createRng } from "../../shared/core/rng";
import { resolveShuffle } from "../../shared/core/shuffle";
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

/** R-020/R-021：向本回合起始区域 Pull；满员截断；等距合法邻接 Kyries 拍板随机（种子可复现）。 */
export function ritePushHeroTowardStart(
  state: GameState,
  hero: BattleEntity,
  startAreaId: string,
  steps: number,
): { readonly state: GameState; readonly areaSteps: number; readonly stanceSteps: number } {
  const b = state.battle!;
  const intent = {
    entityId: hero.id,
    relativeToAreaId: startAreaId,
    move: { direction: "pull" as const, distance: steps },
  };
  let choices: string[] = [];
  let rngCursor = b.rngCursor;
  let entities = b.entities;
  for (;;) {
    const result = resolveShuffle({ entities, areas: b.areas }, intent, choices);
    if (result.status === "resolved") {
      return {
        state: { ...state, battle: { ...b, entities: result.entities, rngCursor } },
        areaSteps: result.areaSteps,
        stanceSteps: result.stanceSteps,
      };
    }
    if (result.status === "needsChoice") {
      const rng = createRng(state.seed);
      for (let i = 0; i < rngCursor; i += 1) rng.next();
      const pick = Math.floor(rng.next() * result.options.length);
      rngCursor += 1;
      choices = [...result.path, result.options[pick]!];
      continue;
    }
    return { state, areaSteps: 0, stanceSteps: 0 };
  }
}

/** 轮末：D/F 有怪物时，Sea Waters 内英雄向起始区域 Pull（最多 2）；该怪物治疗。 */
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
  let state = result.state;
  const events: GameEvent[] = [...result.events];
  let totalAreaSteps = 0;
  let totalStanceSteps = 0;
  for (const hero of b.entities.filter((e) => e.side === "hero" && !e.dead)) {
    const area = b.areas.find((a) => a.id === hero.areaId);
    if (!area?.coveSeaWaters) continue;
    const start = starts[hero.id];
    if (!start || start === hero.areaId) continue;
    const pushed = ritePushHeroTowardStart(state, hero, start, effect.ritePush);
    state = pushed.state;
    totalAreaSteps += pushed.areaSteps;
    totalStanceSteps += pushed.stanceSteps;
  }
  const healed = state.battle!.entities.map((e) => {
    if (e.side !== "monster" || e.dead) return e;
    if (!state.battle!.areas.find((a) => a.id === e.areaId)?.coveRiteOfTheDeep) return e;
    return { ...e, wounds: Math.max(0, e.wounds - heal) };
  });
  return {
    ...result,
    state: { ...state, battle: { ...state.battle!, entities: healed } },
    events: [
      ...events,
      {
        type: "passiveTriggered",
        entityId: "room:cove:08",
        trigger: "coveSeaRites",
        message: `Rite of the Deep：Sea Waters 英雄 Pull≤${effect.ritePush}（实走 ${totalAreaSteps} 区、姿态 ${totalStanceSteps}）；仪式区怪物治疗 ${heal}`,
      },
    ],
  };
}