import { QuestSlots } from "./quest-slots";
import { useState } from "react";
import { CONTENT_PACKS, createCompactQuestSave, loadQuestSave } from "@ddbg/engine";
import { useDungeonStore } from "../store";
import { questSaveKey, writeLocalQuestSave, decodeLocalQuestSave } from "./quest-save-storage";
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

export function QuestSaveControls({ onLoad }: { onLoad?: () => void }) {
  const { game, commands, questStart, restoreTask } = useDungeonStore();
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const restoreJson = (json: string, confirmed = false) => {
    if (useDungeonStore.getState().game !== game)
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
    if (
      questStart &&
      !confirmed &&
      !window.confirm("读取存档会替换当前未保存的进度，确定继续吗？")
    ) {
      setNotice("已取消读取，保留当前进度。");
      return;
    }
    restoreTask(loaded);
    setNotice("已读取进度，可继续当前行动或待选决定。");
    onLoad?.();
  };
  const run = async (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await action();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "存档操作失败，原进度保持不变");
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="save-strip" aria-label="任务存档">
      {questStart && (
        <p data-testid="campaign-active-packs">
          {game.dungeon?.contentPacks
            ? `本战役内容包：${CONTENT_PACKS.filter((p) =>
                game.dungeon!.contentPacks!.includes(p.id),
              )
                .map((p) => p.name)
                .join(" + ")}`
            : "旧存档：沿用原内容目录"}
        </p>
      )}
      <div className="button-row">
        {questStart && (
          <button
            disabled={busy}
            onClick={() =>
              run(async () => {
                const save = createCompactQuestSave(questStart, commands, game, taskSources);
                await writeLocalQuestSave(JSON.stringify(save));
                setNotice("已保存到本机，可刷新后读取继续。");
              })
            }
          >
            保存进度
          </button>
        )}
        <button
          disabled={busy}
          onClick={() =>
            run(async () => {
              const raw = localStorage.getItem(questSaveKey);
              if (!raw) throw new Error("本机还没有任务存档");
              const json = await decodeLocalQuestSave(raw);
              restoreJson(json);
            })
          }
        >
          读取本机存档
        </button>
        <QuestSlots
          disabled={busy}
          restore={(json) => restoreJson(json, true)}
          create={
            questStart
              ? () => ({
                  title:
                    new Date().toLocaleString("zh-CN") +
                    " · 种子 " +
                    questStart.seed +
                    " · " +
                    commands.length +
                    " 步" +
                    (game.battle
                      ? " · 战斗"
                      : game.dungeon?.hamlet
                        ? " · 村庄"
                        : game.dungeon?.position
                          ? " · " + game.dungeon.position
                          : ""),
                  save: createCompactQuestSave(questStart, commands, game, taskSources),
                })
              : undefined
          }
        />
        <details className="save-more" open={!questStart}>
          <summary>存档文件</summary>
          <div>
            {questStart && (
              <button
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    const save = createCompactQuestSave(questStart, commands, game, taskSources);
                    const url = URL.createObjectURL(
                      new Blob([JSON.stringify(save)], { type: "application/json" }),
                    );
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = `ddbg-quest-${questStart.seed}-${commands.length}.json`;
                    link.click();
                    setTimeout(() => URL.revokeObjectURL(url), 1000);
                    setNotice("已导出存档文件，包含完整命令日志，可交付回放。");
                  })
                }
              >
                导出存档文件
              </button>
            )}
            <label className="import-save">
              导入存档文件
              <input
                type="file"
                className="sr-only"
                accept=".json,application/json"
                disabled={busy}
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  if (file) void run(async () => restoreJson(await file.text()));
                }}
              />
            </label>
          </div>
        </details>
      </div>
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}
