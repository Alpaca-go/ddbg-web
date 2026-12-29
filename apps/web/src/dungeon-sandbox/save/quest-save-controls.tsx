import { QuestSlots } from "./quest-slots";
import { useState } from "react";
import type { Command, GameState, QuestStart } from "@ddbg/engine";
import { roster } from "virtual:embark-roster";
import { questSaveKey, writeLocalQuestSave, decodeLocalQuestSave } from "./quest-save-storage";

export function QuestSaveControls({
  active,
  restore,
}: {
  active?: {
    game: GameState;
    commands: readonly Command[];
    questStart: QuestStart;
    save: () => unknown;
  } | null;
  restore: (json: string, confirmed: boolean) => Promise<boolean> | boolean;
}) {
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const restoreJson = async (json: string, confirmed = false) => {
    const loaded = await restore(json, confirmed);
    setNotice(loaded ? "已读取进度，可继续当前行动或待选决定。" : "已取消读取，保留当前进度。");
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
      {active && (
        <p data-testid="campaign-active-packs">
          {active.game.dungeon?.contentPacks
            ? `本战役内容包：${roster.contentPacks
                .filter((p) => active.game.dungeon!.contentPacks!.includes(p.id))
                .map((p) => p.name)
                .join(" + ")}`
            : "旧存档：沿用原内容目录"}
        </p>
      )}
      <div className="button-row">
        {active && (
          <button
            disabled={busy}
            onClick={() =>
              run(async () => {
                const save = active.save();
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
              await restoreJson(json);
            })
          }
        >
          读取本机存档
        </button>
        <QuestSlots
          disabled={busy}
          restore={(json) => restoreJson(json, true)}
          create={
            active
              ? () => ({
                  title:
                    new Date().toLocaleString("zh-CN") +
                    " · 种子 " +
                    active.questStart.seed +
                    " · " +
                    active.commands.length +
                    " 步" +
                    (active.game.battle
                      ? " · 战斗"
                      : active.game.dungeon?.hamlet
                        ? " · 村庄"
                        : active.game.dungeon?.position
                          ? " · " + active.game.dungeon.position
                          : ""),
                  save: active.save(),
                })
              : undefined
          }
        />
        <details className="save-more" open={!active}>
          <summary>存档文件</summary>
          <div>
            {active && (
              <button
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    const save = active.save();
                    const url = URL.createObjectURL(
                      new Blob([JSON.stringify(save)], { type: "application/json" }),
                    );
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = `ddbg-quest-${active.questStart.seed}-${active.commands.length}.json`;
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
      {busy && <p role="status">正在处理存档…</p>}
      {!busy && notice && <p role="status">{notice}</p>}
    </section>
  );
}
