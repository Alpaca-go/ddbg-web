import type { ApplyResult, GameState } from "../core/command";
import { readDungeonQuestProgress, summarizeDungeonQuest } from "./dungeon-quest";
import { isBossQuestId } from "../../core/bosses/quest-script";

/** 探索阶段、掷骰前，全员同意离开；不能跳过已开始的结算。 */
export function canLeaveDungeon(state: GameState): boolean {
  const d = state.dungeon;
  if (isBossQuestId(d?.questDistribution?.questId ?? "") && d?.bossQuestVictory !== true)
    return false;
  if (d?.questDistribution?.questId === "quest:p003") {
    const progress = readDungeonQuestProgress(d);
    if (progress.status !== "matched") return false;
  }
  return !!(
    d &&
    !state.battle &&
    !d.pending &&
    !d.heroes.some((h) => h.dead) &&
    d.layout.nodes.some((n) => n.id === d.position) &&
    (d.phase === "ready" ||
      (d.phase === "awaitingHazards" && d.exploration && !d.exploration.rolls))
  );
}

/** 用同一套离开与摘要规则读取确定的收益。捐献或交还饰品尚待选择时不替玩家选择。 */
export function dungeonExitRewards(state: GameState) {
  const choice = state.dungeon?.pending;
  if (!choice?.id.startsWith("dungeon-exit:")) return;
  const exit = leaveDungeon(state, {
    type: "resolveChoice",
    choiceId: choice.id,
    optionId: "agree",
  });
  if (exit.state.dungeon?.phase !== "exited") return;
  const summary = summarizeDungeonQuest(exit.state).state.dungeon?.questSummary;
  if (summary) return { xp: summary.xpPerHero, stagecoach: summary.stagecoachXp };
}

export function leaveDungeon(
  state: GameState,
  command:
    | { readonly type: "leaveDungeon" }
    | { readonly type: "resolveChoice"; readonly choiceId: string; readonly optionId: string },
): ApplyResult {
  const d = state.dungeon!;
  const refuse = (): ApplyResult => ({
    state,
    events: [
      {
        type: "commandRefused",
        message:
          isBossQuestId(d.questDistribution?.questId ?? "") && d.bossQuestVictory !== true
            ? "Boss 任务须先击败 Boss，不能撤离地牢"
            : "离开须在探索掷骰前且全员同意",
      },
    ],
  });
  if (command.type === "leaveDungeon") {
    if (!canLeaveDungeon(state)) return refuse();
    const pending = {
      id: `dungeon-exit:${d.decision}`,
      prompt: "离开地牢需要全员同意；按已完成目标结算",
      options: [
        { id: "agree", label: "全员同意离开" },
        { id: "decline", label: "取消离开" },
      ],
    };
    return {
      state: { ...state, dungeon: { ...d, decision: d.decision + 1, pending } },
      events: [{ type: "dungeonUpdated", message: "等待全员同意离开；未移动、未掷骰" }],
      pendingChoice: pending,
    };
  }
  if (
    !d.pending?.id.startsWith("dungeon-exit:") ||
    command.choiceId !== d.pending.id ||
    !d.pending.options.some((o) => o.id === command.optionId) ||
    !canLeaveDungeon({ ...state, dungeon: { ...d, pending: null } })
  )
    return refuse();
  const agreed = command.optionId === "agree";
  return {
    state: { ...state, dungeon: { ...d, pending: null, phase: agreed ? "exited" : d.phase } },
    events: [
      {
        type: "dungeonUpdated",
        message: agreed
          ? `全员同意从 ${d.position} 离开地牢，保留金币与英雄状态，下一步核对任务收益`
          : "取消离开，恢复原探索窗口；未消耗骰子或补给",
      },
    ],
  };
}
