import {
  createQuestRecoveryCopy,
  verifyCompactQuestSave,
  readQuestEventHistory,
  loadQuestSave,
  createQuestReplaySession,
} from "@ddbg/engine";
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
  | { kind: "load"; json: string }
  | { kind: "history"; input: Parameters<typeof readQuestEventHistory>[0] };

export type ReplayProgress = { kind: "progress"; completed: number; total: number };
export function replayQuest(
  request: ReplayRequest,
  session?: ReturnType<typeof createQuestReplaySession>,
  progress?: (completed: number, total: number) => void,
) {
  if (request.kind === "history")
    return {
      kind: request.kind,
      history: readQuestEventHistory(request.input, taskSources, progress),
    };
  if (request.kind === "save")
    return {
      kind: request.kind,
      save: request.copy
        ? createQuestRecoveryCopy(request.input, taskSources, request.copy)
        : session
          ? session.verify(request.input)
          : verifyCompactQuestSave(request.input, taskSources),
    };
  const { json } = request;
  const data = JSON.parse(json);
  const loaded =
    session && data?.version === 2
      ? session.load(data, progress)
      : loadQuestSave(
          data,
          taskSources,
          [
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
          ],
          progress,
        );

  return { kind: request.kind, loaded };
}

export type ReplayReply = ReturnType<typeof replayQuest> | { kind: "error"; message: string };

// 此模块独立分包。浏览器主线程和模块 Worker 使用同一组已发布的引擎、目录和验证代码。
export const replayModule = import.meta.url;
if (typeof self !== "undefined" && typeof document === "undefined") {
  const session = createQuestReplaySession(taskSources);
  self.onmessage = (event: MessageEvent<ReplayRequest>) => {
    try {
      self.postMessage(
        replayQuest(event.data, session, (completed, total) => {
          // 长档最多更新二十次。读完命令后仍须核验快照及状态摘要。
          if (total >= 128 && (completed === total || completed % Math.ceil(total / 20) === 0))
            self.postMessage({ kind: "progress", completed, total } satisfies ReplayProgress);
        }),
      );
    } catch (error) {
      self.postMessage({
        kind: "error",
        message: error instanceof Error ? error.message : "存档校验失败",
      } satisfies ReplayReply);
    }
  };
  self.postMessage("ready");
}
