import type { ReplayProgress } from "./quest-replay";
import type { slotInfo } from "./save-summary";
import { useOtherCampaignTab } from "./other-campaign-tab";
import { QuestSlots } from "./quest-slots";
import { useEffect, useState, useRef } from "react";
import type { Command, GameState, QuestStart, QuestSaveV2 } from "@ddbg/engine";
import { roster } from "virtual:embark-roster";
import { saveStatus, type Restore, type SaveMark, type SaveTarget } from "./save-mark";
import {
  questSaveKey,
  saveFailureMessage,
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
    retry: (() => Promise<void>) | null;
    recovery: { label: string; create: () => Promise<QuestSaveV2> } | null;
    saveMark: SaveMark | null;
    backupStep: number | null;
    draftStep: number | null;
    draftKey: string;
    onDraftRemoved: () => void;
    onSaving: ((busy: boolean) => void) | undefined;
    backupWarning: string;
    info: () => ReturnType<typeof slotInfo>;
    saved: (target: SaveTarget, origin?: SaveMark["origin"]) => void;
    assertSession?: () => void;
    assertCurrent: () => void;
  } | null;
  restore: Restore;
}) {
  const shared = useOtherCampaignTab(active?.questStart);
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (!active?.fileMenuOpen) return;
    const outside = (e: Event) => {
      if (!menu.current?.contains(e.target as Node)) active.toggleFiles();
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        active.toggleFiles();
        menu.current?.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [active]);
  const [expanded, setExpanded] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const [notice, setNotice] = useState("");
  const [previousStep, setPreviousStep] = useState(active?.commands);
  if (active?.commands !== previousStep) {
    setPreviousStep(active?.commands);
    setNotice("");
    setExpanded(false);
  }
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
    active?.onSaving?.(true);
    try {
      await action();
    } catch (error) {
      setNotice(saveFailureMessage(error));
    } finally {
      setBusy(false);
      active?.onSaving?.(false);
    }
  };
  return (
    <section
      className="save-strip"
      aria-label="任务存档"
      onBlur={(e) => {
        if (
          expanded &&
          e.relatedTarget instanceof Node &&
          !e.currentTarget.contains(e.relatedTarget)
        )
          setExpanded(false);
      }}
      onKeyDown={(e) => {
        if (
          !expanded ||
          e.key !== "Escape" ||
          e.defaultPrevented ||
          e.currentTarget.querySelector("dialog[open]")
        )
          return;
        e.preventDefault();
        setExpanded(false);
        toggle.current?.focus();
      }}
    >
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
      {active?.game.battle && !active.retry && (
        <button
          type="button"
          ref={toggle}
          className="save-toggle"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          存档管理
        </button>
      )}
      <div className="button-row">
        {active?.retry && (
          <button
            className="restore-latest"
            disabled={busy}
            onClick={() => void run(active.retry!)}
          >
            重试本战
          </button>
        )}
        {active && (
          <button
            disabled={busy}
            onClick={() =>
              run(async () => {
                const unchanged = guardLocalSave(localStorage, questSaveKey);
                const save = await active.save();
                const raw = await writeLocalQuestSave(
                  JSON.stringify(save),
                  localStorage,
                  questSaveKey,
                  () => {
                    (active.assertSession ?? active.assertCurrent)();
                    unchanged();
                  },
                );
                active.saved("quick", { key: questSaveKey, raw });
              })
            }
          >
            保存进度<span aria-hidden="true"> · 快捷档</span>
          </button>
        )}
        <button
          disabled={busy}
          onClick={() =>
            run(async () => {
              const raw = localStorage.getItem(questSaveKey);
              if (!raw) throw new Error("本机还没有快捷档，可在存档位查看手动档与自动备份。");
              const json = await decodeLocalQuestSave(raw);
              await restoreJson(json, "quick", { key: questSaveKey, raw });
            })
          }
        >
          读取快捷档
        </button>
        <QuestSlots
          working={working}
          disabled={busy}
          activeDraftKey={active?.draftKey}
          onDraftRemoved={active?.onDraftRemoved}
          onOpenChange={active?.onSaving}
          restore={restoreJson}
          resume={(json, source, origin) => void run(() => restoreJson(json, source, origin))}
          writeSlot={
            active
              ? async (n, key, check, name) => {
                  const slot = {
                    ...active.info(),
                    name,
                    save: await active.save(),
                  };
                  const raw = await writeLocalQuestSave(
                    JSON.stringify(slot),
                    localStorage,
                    key,
                    () => {
                      active.assertCurrent();
                      check();
                    },
                  );
                  setNotice("");
                  active.saved(n, { key, raw });
                }
              : undefined
          }
        />
        <details ref={menu} className="save-more" open={!active || active.fileMenuOpen}>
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
                    active.toggleFiles();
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
                    active.toggleFiles();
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
      {!busy &&
        (notice || status || shared || active?.backupWarning || active?.saveMark?.change) && (
          <p role="status">
            {notice ? (
              <span className="save-notice">{notice}</span>
            ) : (
              <span
                title={
                  active?.saveMark &&
                  !active.saveMark.change &&
                  active.saveMark.step !== active.commands.length
                    ? "上次手动操作 · " + saveStatus(active.saveMark, active.saveMark.step)
                    : undefined
                }
              >
                {status}
                {active?.game.dungeon?.replacementPreparation?.stage === "skills" &&
                  " · 未确认的选招不保存"}
              </span>
            )}
            {shared && (
              <strong className="backup-warning"> 同种子任务另有页面打开，快捷档共用。</strong>
            )}
            {active?.saveMark?.change && (
              <strong className="backup-warning"> {active.saveMark.change}</strong>
            )}
            {active?.backupWarning && (
              <strong className="backup-warning"> {active.backupWarning}</strong>
            )}
          </p>
        )}
    </section>
  );
}
