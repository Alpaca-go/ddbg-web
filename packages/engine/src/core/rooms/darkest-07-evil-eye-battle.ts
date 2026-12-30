import { rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameState } from "../../shared/core/command";
import { replaceConditionQuirk } from "../../shared/core/conditions";
import { endAfterCasualties, removeCasualties } from "../../shared/dungeon/encounter-casualties";
import { finishTurn } from "../../shared/dungeon/encounter-turn-end";
import { newlyDefeatedIds } from "../../shared/dungeon/encounter-state";
import { triggerBattlePassive } from "../../shared/battle/battle-passive";
import { resolveBattlePressure } from "../../shared/core/pressure";
import { gainEyeQuirk, gainEyeDisease } from "./darkest-07-evil-eye-effects";
export { endTurnEvilEye } from "./darkest-07-evil-eye-effects";

export function chooseEvilEyeQuirk(state: GameState, optionId: string): ApplyResult {
  const b = state.battle!;
  const pending = b.pending;
  if (pending?.type !== "evilEyeQuirk" || !b.conditions)
    return rejectBattleCommand(state, "Evil Eye怪癖选择已过期");
  const applied = replaceConditionQuirk(
    b.conditions,
    b.entities.filter((e) => e.side === "hero"),
    optionId,
  );
  if (applied.status === "refused") return rejectBattleCommand(state, applied.reason);
  const next: GameState = {
    ...state,
    battle: {
      ...b,
      pending: null,
      conditions: applied.pool,
      entities: b.entities.map((e) => applied.heroes.find((h) => h.id === e.id) ?? e),
    },
  };
  const result: ApplyResult = { state: next, events: pending.events };
  if (pending.destroyed) return finishDestroyEye(result, pending.actorId);
  const continued = pending.afterDisease ? result : gainEyeDisease(result, pending.actorId);
  if (
    continued.pendingChoice ||
    continued.events.some((e) => e.type === "commandRefused") ||
    ["halted", "finished"].includes(continued.state.battle!.encounter!.turn.type)
  )
    return continued;
  return finishTurn(continued.state, pending.actorId, continued.events, true);
}

/** 毁眼每场一次，关闭E区负面怪癖，其他凝视区保留。 */
export function destroyEvilEye(state: GameState, actorId: string): ApplyResult {
  const b = state.battle,
    turn = b?.encounter?.turn;
  const hero = b?.entities.find((e) => e.id === actorId);
  if (
    !b ||
    turn?.type !== "hero" ||
    turn.actorId !== actorId ||
    turn.actions < 2 ||
    turn.mustMove ||
    !hero ||
    hero.dead ||
    hero.side !== "hero" ||
    !b.areas.find((a) => a.id === hero.areaId)?.evilGaze ||
    b.evilEyeDestroyed ||
    b.pending ||
    b.shuffleIntents.length ||
    b.shuffleContinuation
  )
    return rejectBattleCommand(state, "毁眼需要当前存活英雄在E区、有2行动且眼睛尚未摧毁");
  return gainEyeQuirk(
    {
      ...state,
      battle: {
        ...b,
        evilEyeDestroyed: true,
        encounter: { ...b.encounter!, turn: { ...turn, actions: turn.actions - 2 } },
      },
    },
    actorId,
    [
      {
        type: "roomInteractionResolved",
        actorId,
        message: "Evil Eye：花2行动摧毁眼睛",
      },
    ],
    true,
    finishDestroyEye,
  );
}

function finishDestroyEye(result: ApplyResult, actorId: string): ApplyResult {
  const b = result.state.battle!;
  const ids = ["aggressive", "defensive", "ranged", "support"].flatMap((stance) =>
    b.entities.filter((e) => e.side === "hero" && !e.dead && e.stance === stance).map((e) => e.id),
  );
  const paid = triggerBattlePassive(b, result.state.seed, ids, { type: "stress", amount: -5 });
  if (paid.status === "refused") return rejectBattleCommand(result.state, paid.reason);
  const pressure = resolveBattlePressure({
    state: { ...result.state, battle: paid.battle },
    events: [...result.events, ...paid.events],
  });
  if (pressure.events.some((e) => e.type === "commandRefused")) return pressure;
  const settled = removeCasualties(pressure, newlyDefeatedIds(b, pressure.state.battle!.entities));
  return endAfterCasualties(settled) ?? finishTurn(settled.state, actorId, settled.events);
}
