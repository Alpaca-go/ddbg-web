import { rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameEvent, GameState } from "../../shared/core/command";
import { gainNegativeQuirk, gainPositiveQuirk } from "../../shared/core/conditions";
import { endAfterCasualties, removeCasualties } from "../../shared/dungeon/encounter-casualties";
import { finishTurn } from "../../shared/dungeon/encounter-turn-end";
import { newlyDefeatedIds } from "../../shared/dungeon/encounter-state";
import type { CoveRoomReviewedEffect } from "../../../../data/src/cove/rooms/room-effect-catalog";
import { coveMechanicsActive } from "../mechanics";
import { coveRoomEffectActive, readActiveCoveRoomEffect } from "./room-active-effect";
import { coveHeroInteractProblem } from "./room-interact";

function twinEffect(
  state: GameState,
): Extract<CoveRoomReviewedEffect, { kind: "twinIdols" }> | undefined {
  const e = readActiveCoveRoomEffect(state.dungeon);
  return e?.kind === "twinIdols" ? e : undefined;
}

function gainIdolQuirk(
  state: GameState,
  actorId: string,
  events: readonly GameEvent[],
  positive: boolean,
): ApplyResult | null {
  const b = state.battle!;
  if (!b.conditions) return rejectBattleCommand(state, "偶像效果需要完整怪癖池");
  const gained = (positive ? gainPositiveQuirk : gainNegativeQuirk)(
    b.conditions,
    b.entities.filter((e) => e.side === "hero"),
    actorId,
    state.seed,
    b.rngCursor,
  );
  if (gained.status === "refused") return rejectBattleCommand(state, gained.reason);
  const next = {
    ...state,
    battle: {
      ...b,
      conditions: gained.pool,
      rngCursor: gained.cursor,
      entities: b.entities.map((e) => gained.heroes.find((h) => h.id === e.id) ?? e),
    },
  };
  return removeCasualties(
    {
      state: next,
      events: [
        ...events,
        {
          type: "passiveTriggered",
          entityId: actorId,
          trigger: positive ? "coveBlessedIdol" : "coveCursedIdol",
          message: `${positive ? "Blessed" : "Cursed"} Idol：获得${positive ? "正面" : "负面"}怪癖 ${gained.quirkId}`,
        },
      ],
    },
    newlyDefeatedIds(b, next.battle.entities),
  );
}

export function endTurnCoveTwinIdols(
  state: GameState,
  actorId: string,
  events: readonly GameEvent[],
): ApplyResult | null {
  if (!coveMechanicsActive(state) || !coveRoomEffectActive(state, "twinIdols")) return null;
  const effect = twinEffect(state);
  if (!effect) return null;
  const b = state.battle!;
  const actor = b.entities.find((e) => e.id === actorId);
  if (!actor || actor.dead || actor.side !== "hero") return null;
  const area = b.areas.find((a) => a.id === actor.areaId);
  if (area?.coveCursedIdol) {
    const result = gainIdolQuirk(state, actorId, events, false);
    return result ? (endAfterCasualties(result) ?? result) : null;
  }
  if (area?.coveBlessedIdol && !effect.blessedIdolActionCost) {
    const result = gainIdolQuirk(state, actorId, events, true);
    return result ? (endAfterCasualties(result) ?? result) : null;
  }
  return null;
}

/** Stygian：Blessed Idol 花费 1 行动获得正面怪癖。 */
export function coveBlessedIdol(
  state: GameState,
  actorId: string,
  mode: "resolve" | "validate" = "resolve",
): ApplyResult {
  if (!coveRoomEffectActive(state, "twinIdols"))
    return rejectBattleCommand(state, "当前房间无 Twin Idols 效果");
  const effect = twinEffect(state);
  if (!effect?.blessedIdolActionCost)
    return rejectBattleCommand(state, "普通房 Blessed Idol 在回合结束自动获得");
  const problem = coveHeroInteractProblem(
    state,
    actorId,
    (id) => id === effect.blessedIdolAreaId,
    1,
  );
  if (problem) return rejectBattleCommand(state, problem);
  const turn = state.battle!.encounter!.turn;
  if (turn.type !== "hero") return rejectBattleCommand(state, "需要英雄回合");
  if (mode === "validate") return { state, events: [] };
  const result = gainIdolQuirk(state, actorId, [], true);
  if (!result || result.events.some((e) => e.type === "commandRefused")) return result!;
  const ended = endAfterCasualties(result);
  if (ended) return ended;
  const spent = {
    ...result,
    state: {
      ...result.state,
      battle: {
        ...result.state.battle!,
        encounter: {
          ...result.state.battle!.encounter!,
          turn: { ...turn, actions: turn.actions - 1 },
        },
      },
    },
    events: [
      ...result.events,
      {
        type: "roomInteractionResolved" as const,
        actorId,
        message: "Blessed Idol（Stygian）：花费 1 行动获得正面怪癖",
      },
    ],
  };
  return turn.actions - 1 <= 0 ? finishTurn(spent.state, actorId, spent.events) : spent;
}
