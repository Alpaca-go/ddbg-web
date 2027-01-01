import type { Command, GameState } from "@ddbg/engine";
import { campaignAction, type Progress } from "./campaign-action";
import type { Follow } from "./view-props";

type Step = ReturnType<typeof campaignAction>;
export type TurnPlan = {
  readonly actorId: string;
  readonly steps: readonly Step[];
  readonly ready: boolean;
};

export type TurnState = Progress & {
  plan: TurnPlan | null;
  planError: string;
  quickSummary: string;
};

export function turnPreview(state: TurnState) {
  return state.plan?.steps.at(-1) ?? state;
}

/** 即使预演触发了战役终局，也要保留战场与撤销入口。 */
export function boardGame(state: TurnState) {
  const { game } = turnPreview(state);
  return game.battle && !game.dungeon?.campaignFailure && !game.dungeon?.campaignVictory
    ? game
    : state.game;
}

/** 读档、渲染和撤销都不触发抽牌。沿用引擎已洗好的顺序，在翻牌后的补给窗口停下。 */
export function canAdvanceOrder(game: GameState) {
  const { battle, dungeon } = game;
  return !!(
    battle?.encounter?.turn.type === "awaitingInitiative" &&
    !battle.pending &&
    !battle.shuffleIntents.length &&
    !battle.shuffleContinuation &&
    !battle.skillPrefix &&
    !game.inventoryOverflowHold &&
    !game.trinketChoice &&
    !dungeon?.pending &&
    !dungeon?.deathTrinketChoice &&
    !dungeon?.replacementPreparation &&
    !dungeon?.campaignFailure &&
    !dungeon?.campaignVictory
  );
}

function advanceOrder(step: Step): Step {
  if (!canAdvanceOrder(step.game) || step.events.some((e) => e.type === "commandRefused"))
    return step;
  const next = campaignAction(step, { type: "drawInitiative" }, false);
  return { ...next, dice: [...step.dice, ...next.dice], quickSummary: step.quickSummary };
}

/** 正式命令、战役日志与保存观察者只在提交时才收到英雄的预演结果。 */
export function planAction(state: TurnState, command: Command, quick: boolean, follow?: Follow) {
  const { plan } = state;
  if (plan?.ready) return state;
  const before = turnPreview(state);
  const turn = before.game.battle?.encounter?.turn;
  if (turn?.type !== "hero" && !plan) {
    const step = campaignAction(
      state,
      command,
      quick && command.type !== "drawInitiative",
      follow === "autoDraw" ? undefined : follow,
    );
    return command.type === "drawInitiative" || !canAdvanceOrder(state.game)
      ? advanceOrder(step)
      : step;
  }

  // 每次玩家输入只有一个撤销点。需要选择的饰品、目标或位移也按原命令逐步预演。
  const actorId = plan?.actorId ?? (turn?.type === "hero" ? turn.actorId : undefined);
  if (!actorId) return state;
  const step = campaignAction(before, command, false, follow);
  const refused = step.events.find((e) => e.type === "commandRefused");
  if (refused || step.commands === before.commands) {
    return { planError: refused?.message ?? "当前操作不可用" };
  }
  const after = step.game.battle?.encounter?.turn;
  const ready = after?.type !== "hero" || after.actorId !== actorId;
  return {
    plan: { actorId, steps: [...(plan?.steps ?? []), step], ready },
    planError: "",
  };
}

export function undoPlannedAction(state: TurnState) {
  const { plan } = state;
  if (!plan) return state;
  const steps = plan.steps.slice(0, -1);
  return { plan: steps.length ? { ...plan, steps, ready: false } : null, planError: "" };
}

export function commitPlannedTurn(state: TurnState) {
  const plan = state.plan;
  const result = plan?.steps.at(-1);
  if (!plan?.ready || !result) return state;
  // 直接采用已验证的不可变结果，避免重复掷骰或重复消耗。
  return { ...advanceOrder(result), dice: [], plan: null, planError: "" };
}

const preference = "ddbg.battle.round-order";
export function readRoundOrder() {
  try {
    return localStorage.getItem(preference) !== "manual";
  } catch {
    return true;
  }
}
export function rememberRoundOrder(enabled: boolean) {
  try {
    localStorage.setItem(preference, enabled ? "auto" : "manual");
  } catch {
    /* 禁止存储时仍可在本页切换。 */
  }
}
