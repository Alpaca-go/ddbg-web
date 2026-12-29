import { resolvePreparedMonsterAction } from "./battle-monster-prepared";
import { prepareMonsterAction } from "./battle-monster-action";
import { rejectBattleCommand } from "./reject-battle-command";
import type { ApplyResult, GameEvent, GameState } from "../core/command";

export type AutoMonsterTurnCommand = {
  readonly type: "autoMonsterTurn";
  readonly actorId: string;
};

/**
 * Phase 6：中途 Boss 的自动回合。
 * 只组合已有公开步骤：按姿态 d10 选招 → 定位 → 按目标优先级选目标 → 施放。
 * 需要玩家决定的地方（例如怪物落点、位移方向）不替玩家选：原样返回 `pendingChoice`。
 */
export function autoMonsterTurn(
  state: GameState,
  command: AutoMonsterTurnCommand,
  historicalCollectorPlacement = false,
  historicalFanaticRules = false,
  historicalShufflingHorror = false,
  ancestorReplicationSlot?: number,
): ApplyResult {
  const battle = state.battle;
  const turn = battle?.encounter?.turn;
  if (!battle || turn?.type !== "monster" || turn.actorId !== command.actorId)
    return rejectBattleCommand(state, "自动回合只能由当前怪物回合的使用者发起");
  const events: GameEvent[] = [];
  let current = state;

  const action = battle.monsterAction?.actorId === command.actorId ? battle.monsterAction : null;
  if (
    ancestorReplicationSlot !== undefined &&
    action &&
    action.skillSlot !== ancestorReplicationSlot
  )
    return rejectBattleCommand(state, "必须使用本回合已保存的复制术");
  if (!action) {
    const prepared = prepareMonsterAction(
      current,
      {
        type: "prepareMonsterAction",
        actorId: command.actorId,
      },
      historicalCollectorPlacement,
      historicalFanaticRules,
      historicalShufflingHorror,
      ancestorReplicationSlot,
    );
    if (prepared.events.some((event) => event.type === "commandRefused")) return prepared;
    events.push(...prepared.events);
    current = prepared.state;
    // 纯自身技能（例如 Mammoth Revivify）在选招时已结算并结束回合。
    if (!current.battle?.monsterAction) return { state: current, events };
    if (current.battle.pending)
      return { state: current, events, pendingChoice: current.battle.pending.choice };
  }

  return resolvePreparedMonsterAction(current, command.actorId, events);
}
