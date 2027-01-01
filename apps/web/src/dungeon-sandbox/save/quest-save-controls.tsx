import type { ReplayProgress } from "./quest-replay";
import type { slotInfo } from "./save-summary";
import { useOtherCampaignTab } from "./other-campaign-tab";
import { QuestSlots } from "./quest-slots";
import { useLayoutEffect, useState } from "react";
import { useDisclosureDismiss } from "../../shared/use-disclosure-dismiss";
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
    previewing?: boolean;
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
  const menu = useDisclosureDismiss(active?.toggleFiles);
  useLayoutEffect(() => {
    if (active?.fileMenuOpen && document.activeElement === document.body)
      menu.current?.querySelector("summary")?.focus({ preventScroll: true });
  }, [active?.fileMenuOpen, menu]);
  const [notice, setNotice] = useState("");
  const [previousStep, setPreviousStep] = useState(active?.commands);
  if (active?.commands !== previousStep) {
    setPreviousStep(active?.commands);
    setNotice("");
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
  const quickLoad = (
    <button
      disabled={busy}
      onClick={(event) => {
        event.currentTarget.closest("dialog")?.close();
        if (active?.fileMenuOpen) active.toggleFiles();
        void run(async () => {
          const raw = localStorage.getItem(questSaveKey);
          if (!raw) throw new Error("本机还没有快捷档，可在存档位查看手动档与自动备份。");
          const json = await decodeLocalQuestSave(raw);
          await restoreJson(json, "quick", { key: questSaveKey, raw });
        });
      }}
    >
      读取快捷档
    </button>
  );
  const importSave = (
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
          if (!file) return;
          event.currentTarget.closest("dialog")?.close();
          void run(async () => restoreJson(await readQuestFile(file), "file"));
        }}
      />
    </label>
  );
  const slots = (
    <QuestSlots
      homeTools={
        !active && (
          <div className="home-save-tools">
            {quickLoad}
            {importSave}
          </div>
        )
      }
      working={working}
      disabled={busy}
      activeDraftKey={active?.draftKey}
      onDraftRemoved={active?.onDraftRemoved}
      onOpenChange={(open) => {
        active?.onSaving?.(open);
        if (!open && active?.fileMenuOpen) {
          active.toggleFiles();
          menu.current?.querySelector("summary")?.focus();
        }
      }}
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
              const raw = await writeLocalQuestSave(JSON.stringify(slot), localStorage, key, () => {
                active.assertCurrent();
                check();
              });
              setNotice("");
              active.saved(n, { key, raw });
            }
          : undefined
      }
    />
  );
  return (
    <section className="save-strip" aria-label="任务存档">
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
            title={
              active.previewing ? "只保存已确认的进度，当前回合预演不写入存档" : "保存到本机快捷档"
            }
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
            保存进度
          </button>
        )}
        {!active ? (
          slots
        ) : (
          <details ref={menu} className="save-more" open={active.fileMenuOpen}>
            <summary
              role="button"
              aria-expanded={active.fileMenuOpen}
              onClick={(event) => {
                event.preventDefault();
                active.toggleFiles();
              }}
            >
              存档管理
            </summary>
            <div className="save-menu">
              <div className="local-actions">
                {quickLoad}
                {slots}
              </div>
              <strong>存档文件</strong>
              <p data-testid="campaign-active-packs">
                {active.game.dungeon?.contentPacks
                  ? `本战役内容包：${roster.contentPacks
                      .filter((p) => active.game.dungeon!.contentPacks!.includes(p.id))
                      .map((p) => p.name)
                      .join(" + ")}`
                  : "旧存档：沿用原内容目录"}
              </p>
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
              {typeof CompressionStream !== "undefined" && (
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
              {active.recovery && (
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
              {importSave}
            </div>
          </details>
        )}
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
                {active?.previewing && " · 不含预演"}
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
