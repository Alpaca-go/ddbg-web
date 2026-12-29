import type { slotInfo } from "./save-summary";
import { QuestSlots } from "./quest-slots";
import { useState } from "react";
import type { Command, GameState, QuestStart, QuestSaveV2 } from "@ddbg/engine";
import { roster } from "virtual:embark-roster";
import { saveStatus, type SaveMark, type SaveTarget } from "./save-mark";
import {
  questSaveKey,
  guardLocalSave,
  writeLocalQuestSave,
  decodeLocalQuestSave,
  downloadQuestFile,
} from "./quest-save-storage";

export function QuestSaveControls({
  active,
  restore,
}: {
  active?: {
    game: GameState;
    commands: readonly Command[];
    questStart: QuestStart;
    save: () => Promise<QuestSaveV2>;
    recovery: { label: string; create: () => Promise<QuestSaveV2> } | null;
    saveMark: SaveMark | null;
    backupStep: number | null;
    backupWarning: string;
    info: () => ReturnType<typeof slotInfo>;
    saved: (target: SaveTarget) => void;
    assertCurrent: () => void;
  } | null;
  restore: (json: string, target: SaveTarget) => Promise<boolean> | boolean;
}) {
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const status =
    active &&
    (active.saveMark || active.backupStep === null
      ? saveStatus(active.saveMark, active.commands.length)
      : "自动备份 · 第 " +
        active.backupStep +
        " 步" +
        (active.commands.length > active.backupStep
          ? " · 当前 " + active.commands.length + " 步"
          : ""));
  const restoreJson = async (json: string, source: SaveTarget) => {
    const loaded = await restore(json, source);
    setNotice(loaded ? "" : "已取消读取，保留当前进度。");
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
          disabled={busy}
          restore={restoreJson}
          writeSlot={
            active
              ? async (n, key, check) => {
                  const slot = {
                    ...active.info(),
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
        <details className="save-more" open={!active}>
          <summary>存档文件</summary>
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
                accept=".json,application/json"
                disabled={busy}
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  if (file) void run(async () => restoreJson(await file.text(), "file"));
                }}
              />
            </label>
          </div>
        </details>
      </div>
      {busy && <p role="status">正在处理存档…</p>}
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
