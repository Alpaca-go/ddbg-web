import { createCompactQuestSave, isAbsoluteNothingnessEntity } from "@ddbg/engine";
import { taskSources } from "../../../src/dungeon-sandbox/task-sources";
import { mixedMissions } from "./mixed";
import { playMissions } from "./player";
import { mixed, openCampaign } from "./starts";

/** E2E 复用整局路线，保留首形态的三枚区域棋子、两个交接点及胜利确认前的 v2 存档。 */
export function finalBattleSaves() {
  const saves: string[] = [];
  playMissions(openCampaign(mixed), mixedMissions, false, (progress) => {
    const { game, commands } = progress;
    const form = game.dungeon?.finalFormSequence;
    const turn = game.battle?.encounter?.turn;
    if (
      (saves.length === 0 &&
        turn?.type === "awaitingInitiative" &&
        game.battle?.entities.some(isAbsoluteNothingnessEntity)) ||
      (form?.status === "awaitingDeployment" &&
        form.completedForms.length &&
        commands.at(-1)?.type === "finishDungeonBattle") ||
      (form?.status === "fighting" &&
        form.completedForms.length === 2 &&
        turn?.type === "finished" &&
        turn.outcome === "victory")
    )
      saves.push(JSON.stringify(createCompactQuestSave(mixed, commands, game, taskSources)));
    return progress;
  });
  return saves;
}
