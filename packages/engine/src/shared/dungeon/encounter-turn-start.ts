import { trackPackWounds } from "../core/pack-hooks";
import {
  readPackMonsterSkipActionMessage,
  runPackBeforeFinishTurnStart,
  runPackTurnStartAfterStatus,
} from "../core/encounter-pack-hooks";
import { rejectBattleCommand } from "../battle/reject-battle-command";
import type { ApplyResult } from "../core/command";
import { resolveTurnStartStatus } from "../battle/battle-status";
import { pressureCasualties, resolveBattlePressure } from "../core/pressure";
import { clearTemplarsSpikesTurnTracking } from "../../core/bosses/templars/templars-spikes";
import { isAbsoluteNothingnessEntity } from "../../core/bosses/ancestor/ancestor2-absolute-nothingness";
import { removeCasualties, endAfterCasualties } from "./encounter-casualties";
import { finishTurn } from "./encounter-turn-end";

/** 意志触发（含待选补给）完成后，只执行一次压力、状态与死亡收尾。 */
export function completeTurnStart(result: ApplyResult, actorId: string): ApplyResult {
  const turnActor = result.state.battle!.entities.find((entity) => entity.id === actorId);
  if (turnActor?.side === "hero" && result.state.battle!.templarsSpikesResolvedThisTurn?.length) {
    result = {
      ...result,
      state: {
        ...result.state,
        battle: clearTemplarsSpikesTurnTracking(result.state.battle!),
      },
    };
  }
  const before = result.state.battle!;
  const pressure = resolveBattlePressure(result);
  if (pressure.events.some((event) => event.type === "commandRefused")) return pressure;
  const battle = pressure.state.battle!;
  const actor = battle.entities.find((entity) => entity.id === actorId)!;
  const status = actor.dead
    ? {
        status: "resolved" as const,
        entity: actor,
        rngCursor: battle.rngCursor,
        events: [],
        stunned: false,
      }
    : resolveTurnStartStatus(actor, pressure.state.seed, battle.rngCursor);
  if (status.status === "refused") return rejectBattleCommand(result.state, status.reason);
  const turn = battle.encounter!.turn;
  const started: ApplyResult = {
    state: {
      ...pressure.state,
      battle: {
        ...battle,
        entities: battle.entities.map((entity) => (entity.id === actorId ? status.entity : entity)),
        rngCursor: status.rngCursor,
        encounter: {
          ...battle.encounter!,
          turn: turn.type === "hero" ? { ...turn, actions: status.stunned ? 1 : 2 } : turn,
        },
      },
    },
    events: [...pressure.events, ...status.events],
  };
  const afterRoomEffects = runPackTurnStartAfterStatus(
    trackPackWounds(pressure.state, started),
    actorId,
  );
  const triggerDeaths = pressure.events.flatMap((event) =>
    event.type === "heroHealthResolved" && event.resolution.deathblow ? [event.entityId] : [],
  );
  return finishTurnStartAfterStatus(
    afterRoomEffects,
    actorId,
    status.entity.dead,
    status.stunned,
    [
      ...pressureCasualties(before, pressure),
      ...triggerDeaths,
      ...(status.entity.dead ? [actorId] : []),
    ].filter((id, index, ids) => ids.indexOf(id) === index),
  );
}

/** 回合开始状态已结算；释放待选续接只能进入这里，不能重复状态或掷骰。 */
export function finishTurnStartAfterStatus(
  result: ApplyResult,
  actorId: string,
  dead: boolean,
  stunned: boolean,
  ids: readonly string[],
): ApplyResult {
  const release = runPackBeforeFinishTurnStart(result, {
    actorId,
    dead,
    stunned,
    casualtyIds: ids,
  });
  if (release) return release;
  const actor = result.state.battle!.entities.find((e) => e.id === actorId)!;
  const removed = removeCasualties(result, ids);
  const packSkipMessage = readPackMonsterSkipActionMessage(removed.state, actorId);
  return (
    endAfterCasualties(removed) ??
    (isAbsoluteNothingnessEntity(actor)
      ? finishTurn(removed.state, actorId, [
          ...removed.events,
          {
            type: "dungeonUpdated",
            message: "Absolute Nothingness 无战斗行动，自动结束怪物回合",
          },
        ])
      : packSkipMessage
        ? finishTurn(removed.state, actorId, [
            ...removed.events,
            { type: "dungeonUpdated", message: packSkipMessage },
          ])
        : dead || (actor.side === "monster" && stunned)
          ? finishTurn(removed.state, actorId, removed.events)
          : removed)
  );
}
