import { createQuestRecoveryCopy, verifyCompactQuestSave, loadQuestSave } from "@ddbg/engine";
import {
  legacyTaskSources,
  preWarrensTaskSources,
  preLevelThreeMonsterTaskSources,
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

export type ReplayRequest =
  | {
      kind: "save";
      input: Parameters<typeof verifyCompactQuestSave>[0];
      copy?: Parameters<typeof createQuestRecoveryCopy>[2];
    }
  | { kind: "load"; json: string };

export function replayQuest(request: ReplayRequest) {
  if (request.kind === "save")
    return {
      kind: request.kind,
      save: request.copy
        ? createQuestRecoveryCopy(request.input, taskSources, request.copy)
        : verifyCompactQuestSave(request.input, taskSources),
    };
  const { json } = request;
  const loaded = loadQuestSave(JSON.parse(json), taskSources, [
    preLevelThreeMonsterTaskSources,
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

  return { kind: request.kind, loaded };
}

export type ReplayReply = ReturnType<typeof replayQuest> | { kind: "error"; message: string };

// 此模块独立分包。浏览器主线程和模块 Worker 使用同一组已发布的引擎、目录和验证代码。
export const replayModule = import.meta.url;
if (typeof self !== "undefined" && typeof document === "undefined") {
  self.onmessage = (event: MessageEvent<ReplayRequest>) => {
    try {
      self.postMessage(replayQuest(event.data));
    } catch (error) {
      self.postMessage({
        kind: "error",
        message: error instanceof Error ? error.message : "存档校验失败",
      } satisfies ReplayReply);
    }
  };
  self.postMessage("ready");
}
