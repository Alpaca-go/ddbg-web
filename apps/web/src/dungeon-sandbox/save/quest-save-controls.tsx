import type { ReplayProgress } from "./quest-replay";
import type { slotInfo } from "./save-summary";
import { QuestSlots } from "./quest-slots";
import { useState } from "react";
import type { Command, GameState, QuestStart, QuestSaveV2 } from "@ddbg/engine";
import { roster } from "virtual:embark-roster";
import { saveStatus, type Restore, type SaveMark, type SaveTarget } from "./save-mark";
import {
  questSaveKey,
  guardLocalSave,
  writeLocalQuestSave,
  decodeLocalQuestSave,
  downloadQuestFile,
  gzipQuestText,
  readQuestFile,
} from "./quest-save-storage";

export function QuestSaveControls({
  active,
  restore,
}: {
  active?: {
    fileMenuOpen: boolean;
    toggleFiles: () => void;
    game: GameState;
    commands: readonly Command[];
    questStart: QuestStart;
    save: () => Promise<QuestSaveV2>;
    recovery: { label: string; create: () => Promise<QuestSaveV2> } | null;
    saveMark: SaveMark | null;
    backupStep: number | null;
    draftStep: number | null;
    backupWarning: string;
    info: () => ReturnType<typeof slotInfo>;
    saved: (target: SaveTarget) => void;
    assertCurrent: () => void;
  } | null;
  restore: Restore;
}) {
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<ReplayProgress>();
  const working = progress ? (
    <span className="replay-progress">
      {progress.completed === progress.total
        ? "正在核验快照"
        : "回放 " + progress.completed + " / " + progress.total + " 步"}
      <progress aria-label="存档回放进度" max={progress.total} value={progress.completed} />
    </span>
  ) : (
    "正在处理存档…"
  );
  const status =
    active &&
    saveStatus(active.saveMark, active.commands.length, active.backupStep, active.draftStep);
  const restoreJson = async (json: string, source: SaveTarget, origin?: SaveMark["origin"]) => {
    try {
      const loaded = await restore(json, source, { origin, progress: setProgress });
      setNotice(loaded ? "" : "已取消读取，保留当前进度。");
    } finally {
      setProgress(undefined);
    }
  };
  const run = async (action: () => Promise<void>) => {
    if (busy) return;
    setNotice("");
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
                const unchanged = guardLocalSave(localStorage, questSaveKey);
                const save = await active.save();
                await writeLocalQuestSave(JSON.stringify(save), localStorage, questSaveKey, () => {
                  active.assertCurrent();
                  unchanged();
                });
                active.saved("quick");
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
              await restoreJson(json, "quick");
            })
          }
        >
          读取本机存档
        </button>
        <QuestSlots
          working={working}
          disabled={busy}
          restore={restoreJson}
          writeSlot={
            active
              ? async (n, key, check, name) => {
                  const slot = {
                    ...active.info(),
                    ...(name ? { name } : {}),
                    save: await active.save(),
                  };
                  await writeLocalQuestSave(JSON.stringify(slot), localStorage, key, () => {
                    active.assertCurrent();
                    check();
                  });
                  setNotice("");
                  active.saved(n);
                }
              : undefined
          }
        />
        <details className="save-more" open={!active || active.fileMenuOpen}>
          <summary
            onClick={
              active
                ? (event) => {
                    event.preventDefault();
                    active.toggleFiles();
                  }
                : undefined
            }
          >
            存档文件
          </summary>
          <div>
            {active && (
              <button
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    const save = await active.save();
                    active.assertCurrent();
                    downloadQuestFile(save);
                    active.saved("file");
                  })
                }
              >
                导出存档文件
              </button>
            )}
            {active && typeof CompressionStream !== "undefined" && (
              <button
                disabled={busy}
                title="相同的 JSON 存档，使用 gzip 压缩，可直接导入"
                onClick={() =>
                  run(async () => {
                    const save = await active.save();
                    const bytes = await gzipQuestText(JSON.stringify(save));
                    active.assertCurrent();
                    downloadQuestFile(save, bytes);
                    active.saved("file");
                    setNotice(
                      "已发起第 " +
                        save.commands.length +
                        " 步压缩存档下载 · " +
                        Math.ceil(bytes.byteLength / 1024) +
                        " KiB",
                    );
                  })
                }
              >
                导出压缩档 .gz
              </button>
            )}
            {active?.recovery && (
              <button
                disabled={busy}
                title="导出较早的存档副本。当前进度和所有存档位均保持不变。"
                onClick={() => {
                  const point = active.recovery;
                  if (!point) return;
                  void run(async () => {
                    const copy = await point.create();
                    active.assertCurrent();
                    downloadQuestFile(copy);
                    setNotice(`已请求下载第 ${copy.commands.length} 步副本，导入可继续。`);
                  });
                }}
              >
                {active.recovery.label}
              </button>
            )}
            <label className="import-save">
              导入存档文件
              <input
                type="file"
                className="sr-only"
                accept=".json,.gz,application/json,application/gzip"
                disabled={busy}
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  if (file) void run(async () => restoreJson(await readQuestFile(file), "file"));
                }}
              />
            </label>
          </div>
        </details>
      </div>
      {busy && <p role="status">{working}</p>}
      {!busy && (notice || status || active?.backupWarning) && (
        <p role="status">
          {notice && <span>{notice}</span>} {status}
          {active?.backupWarning && (
            <strong className="backup-warning"> {active.backupWarning}</strong>
          )}
        </p>
      )}
    </section>
  );
}
