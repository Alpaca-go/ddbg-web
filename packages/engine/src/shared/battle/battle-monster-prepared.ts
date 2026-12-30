import { moveMonsterToRange } from "./battle-monster-movement";
import { playMonsterSkill } from "./battle-skill-flow";
import { rejectBattleCommand } from "./reject-battle-command";
import type { ApplyResult, GameEvent, GameState } from "../core/command";

/** 只继续已经选好的目标与技能。中途首领的专属动作不得重新进入选招流程。 */
export function resolvePreparedMonsterAction(
  state: GameState,
  actorId: string,
  priorEvents: readonly GameEvent[] = [],
): ApplyResult {
  const turn = state.battle?.encounter?.turn;
  if (turn?.type !== "monster" || turn.actorId !== actorId)
    return rejectBattleCommand(state, "自动回合只能由当前怪物回合的使用者发起");
  const selected = state.battle?.monsterAction;
  if (!selected || selected.actorId !== actorId)
    return rejectBattleCommand(state, "自动回合缺少已保存的选招 / 目标");
  let current = state;
  const events = [...priorEvents];
  if (!selected.positioned) {
    const moved = moveMonsterToRange(current, {
      type: "moveMonsterToRange",
      actorId: actorId,
    });
    if (moved.events.some((event) => event.type === "commandRefused")) return moved;
    events.push(...moved.events);
    current = moved.state;
    if (current.battle?.pending)
      return { state: current, events, pendingChoice: current.battle.pending.choice };
    // 不可达 / 无出手位时，定位步骤会直接跳过并结束回合，不再有 monsterAction。
    if (!current.battle?.monsterAction) return { state: current, events };
  }

  const action2 = current.battle!.monsterAction;
  if (!action2) return rejectBattleCommand(current, "自动回合缺少已保存的选招 / 目标");
  const played = playMonsterSkill(current, {
    type: "playMonsterSkill",
    actorId: actorId,
    skillSlot: action2.skillSlot,
    targetId: action2.targetId,
  });
  return {
    state: played.state,
    events: [...events, ...played.events],
    ...(played.pendingChoice ? { pendingChoice: played.pendingChoice } : {}),
  };
}
