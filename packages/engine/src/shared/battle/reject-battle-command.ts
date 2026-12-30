import type { GameState, ApplyResult, GameEvent } from "../core/command";

export function rejectBattleCommand(
  state: GameState,
  reason: string | Extract<GameEvent, { type: "commandRefused" }>,
): ApplyResult {
  return {
    state,
    events: [typeof reason === "string" ? { type: "commandRefused", message: reason } : reason],
    ...(state.battle?.pending ? { pendingChoice: state.battle.pending.choice } : {}),
  };
}

export function rejectDisplacement(
  state: GameState,
  to: string,
  reason: "targetOnly" | "noCandidate" | "noDestination",
) {
  const detail =
    reason === "targetOnly"
      ? `${to} 区只有攻击目标，不能将其挤出`
      : reason === "noCandidate"
        ? `${to} 区没有可挤出的角色`
        : `${to} 区可挤出的角色都没有合法的相邻去处`;
  return rejectBattleCommand(state, {
    type: "commandRefused",
    message: `挤出受阻。${detail}。本次未移动，骰点和回合不变。`,
    blockedDisplacement: true,
  });
}
