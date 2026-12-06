import { rejectBattleCommand } from "../../shared/battle/battle";
import type { ApplyResult, GameEvent } from "../../shared/core/command";
import { triggerBattlePassive } from "../../shared/battle/battle-passive";
import { resolveBattlePressure } from "../../shared/core/pressure";
import { coveMechanicsActive } from "../mechanics";
import { coveRoomEffectActive } from "./room-active-effect";

/** R-048：Deep Pool 区域内英雄回合开始跳过第一次行动（有效 1 行动）。 */
export function beginHeroTurnCoveDeepPool(
  result: ApplyResult,
  actorId: string,
): ApplyResult | null {
  if (!coveMechanicsActive(result.state) || !coveRoomEffectActive(result.state, "deepPool"))
    return null;
  const battle = result.state.battle!;
  const actor = battle.entities.find((e) => e.id === actorId);
  const area = battle.areas.find((a) => a.id === actor?.areaId);
  const turn = battle.encounter?.turn;
  if (
    !actor ||
    actor.dead ||
    actor.side !== "hero" ||
    !area?.coveDeepPool ||
    turn?.type !== "hero" ||
    turn.actorId !== actorId
  )
    return null;
  const events: GameEvent[] = [...result.events];
  let state = result.state;
  let pendingChoice = result.pendingChoice;
  if (area.coveDeepPoolStress) {
    const passive = triggerBattlePassive(battle, state.seed, [actorId], {
      type: "stress",
      amount: 1,
    });
    if (passive.status === "refused") return rejectBattleCommand(state, passive.reason);
    const pressure = resolveBattlePressure({
      state: { ...state, battle: passive.battle },
      events: [...events, ...passive.events],
    });
    if (pressure.events.some((e) => e.type === "commandRefused"))
      return rejectBattleCommand(state, "Deep Pool 压力结算失败");
    state = pressure.state;
    events.length = 0;
    events.push(...pressure.events);
    pendingChoice = pressure.pendingChoice;
  }
  const currentTurn = state.battle!.encounter?.turn;
  const updatedTurn =
    currentTurn?.type === "hero" && currentTurn.actorId === actorId && currentTurn.actions > 1
      ? { ...currentTurn, actions: 1 }
      : currentTurn;
  return {
    state: {
      ...state,
      battle: {
        ...state.battle!,
        encounter: {
          ...state.battle!.encounter!,
          ...(updatedTurn ? { turn: updatedTurn } : {}),
        },
      },
    },
    events: [
      ...events,
      {
        type: "passiveTriggered",
        entityId: actorId,
        trigger: "coveDeepPool",
        message: "A Deep Pool：本区开始回合跳过第一次行动",
      },
    ],
    ...(pendingChoice ? { pendingChoice } : {}),
  };
}
