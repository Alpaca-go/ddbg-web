import {
  createCompactQuestSave,
  loadQuestSave,
  type GameState,
  type Command,
  type QuestStart,
} from "@ddbg/engine";
import { useDungeonStore } from "../store";
import {
  legacyTaskSources,
  preWarrensTaskSources,
  previousTaskSources,
  sixHeroTaskSources,
  preBossTaskSources,
  preHeroStatReviewTaskSources,
  preAbominationTaskSources,
  preDarkestTaskSources,
  preTemplarsTaskSources,
  preShufflingHorrorTaskSources,
  preMammothCystTaskSources,
  preFinalBattleBossCatalogTaskSources,
  preFanaticTaskSources,
  preCollectorTaskSources,
  preProphetTaskSources,
  preNecromancerTaskSources,
  taskSources,
} from "../task-sources";

export function saveQuest(questStart: QuestStart, commands: readonly Command[], game: GameState) {
  return createCompactQuestSave(questStart, commands, game, taskSources);
}

export function restoreQuest(json: string, expectedGame?: GameState, confirmed = false) {
  const { game, questStart, restoreTask } = useDungeonStore.getState();
  if (expectedGame ? game !== expectedGame : questStart !== null)
    throw new Error("读取期间进度已变化，请再次读取存档");
  const loaded = loadQuestSave(JSON.parse(json), taskSources, [
    preWarrensTaskSources,
    preHeroStatReviewTaskSources,
    preTemplarsTaskSources,
    preShufflingHorrorTaskSources,
    preMammothCystTaskSources,
    preFinalBattleBossCatalogTaskSources,
    preFanaticTaskSources,
    preCollectorTaskSources,
    preProphetTaskSources,
    preNecromancerTaskSources,
    preDarkestTaskSources,
    preAbominationTaskSources,
    preBossTaskSources,
    sixHeroTaskSources,
    previousTaskSources,
    legacyTaskSources,
  ]);
  if (questStart && !confirmed && !window.confirm("读取存档会替换当前未保存的进度，确定继续吗？"))
    return false;
  restoreTask(loaded);
  return true;
}
