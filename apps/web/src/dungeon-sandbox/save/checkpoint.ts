import type { GameState, Command } from "@ddbg/engine";

export function checkpoint(before: GameState, game: GameState, command: Command) {
  const prev = before.dungeon;
  const d = game.dungeon;
  if (!prev || !d || d.campaignFailure || d.campaignVictory) return;
  if (command.type === "deployFinalBattleForm") return "最终战 · 新形态";
  if (command.type === "finishDungeonBattle") return "战斗结束";
  if (game.battle && !before.battle) return "进入战斗";
  if (d.darkest && !prev.darkest) return "进入最暗地牢";
  if (command.type === "advanceRuinsAct") return "进入下一幕";
  if (command.type === "prepareFinalBattleForms") return "最终战准备";
  if (d.phase === "inHamlet" && prev.phase !== "inHamlet") return "回到村庄";
  if (d.questSummary && !prev.questSummary) return "任务结算";
  if (
    prev.hamlet?.phase === "heroActions" &&
    (d.hamlet?.phase === "awaitingCaretaker" || d.hamlet?.phase === "preparationComplete")
  )
    return "村庄第 " + prev.hamlet.day + " 天结束";
  if (d.phase === "awaitingProvisions" && prev.phase !== "awaitingProvisions") return "进入地牢";
  if (
    command.type === "beginDungeonExploration" ||
    (prev.phase === "ready" &&
      d.phase === "awaitingHazards" &&
      d.exploration &&
      !d.exploration.rolls)
  )
    return "开始探索";
}
