import { guardLocalSave, questSaveKey, saveFailureMessage } from "./quest-save-storage";
import { useEffect, useRef, useState } from "react";
import type { FormalHeroName } from "@ddbg/engine";
import { HeroPortrait } from "../../card-art/hero-portrait";
import { heroTitles } from "../../shared/hero-name";
import { localSaveUsage, removeDraft, isDraft, type SavedRecord } from "./automatic-storage";
import type { SaveTarget } from "./save-mark";
import { latestEnding, latestRecovery, readRows, slotTarget, type Row } from "./slot-record";
import "./quest-slots.css";

function origin(row: Row): SavedRecord | undefined {
  return row.raw === null ? undefined : { key: row.key, raw: row.raw };
}

function SlotDetail({ row }: { row: Row }) {
  const s = row.summary;
  return (
    <div className="slot-info">
      {row.name && <strong className="slot-name">{row.name}</strong>}
      {s && (
        <div className="slot-headline">
          <strong>
            {s.act} · {s.quest}
          </strong>
          <em>{s.phase}</em>
        </div>
      )}
      <small>{row.corrupt ? "记录损坏，无法读取" : (row.title ?? "空存档")}</small>
      {s && (
        <>
          <div className="slot-resources">
            <span>{s.mode}</span> · {s.packs} · <b>{s.gold} 金</b>
          </div>
          {s.context && <small className="slot-context">{s.context}</small>}
          <ol aria-label="保存时队伍">
            {s.party.map((hero, i) => {
              const name = hero.name as FormalHeroName;
              return (
                <li key={i} data-dead={hero.dead}>
                  <HeroPortrait name={name} key={name} />
                  <span>
                    席{i + 1} · {heroTitles[name]}
                    <br />
                    {hero.dead ? (
                      "已阵亡"
                    ) : (
                      <>
                        <strong aria-label="生命">
                          {hero.life === undefined
                            ? "—"
                            : Math.max(0, hero.life - hero.wounds) + "/" + hero.life}
                        </strong>{" "}
                        压力 {hero.stress}
                      </>
                    )}
                  </span>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </div>
  );
}

export function QuestSlots({
  homeTools,
  writeSlot,
  working,
  restore,
  disabled,
  resume,
  activeDraftKey,
  onDraftRemoved,
  onOpenChange,
}: {
  homeTools: React.ReactNode;
  activeDraftKey: string | undefined;
  onDraftRemoved: (() => void) | undefined;
  onOpenChange: ((open: boolean) => void) | undefined;
  working: React.ReactNode;
  writeSlot:
    ((n: number, key: string, check: () => void, name: string) => Promise<void>) | undefined;
  restore: (json: string, target: SaveTarget, origin?: SavedRecord) => Promise<void>;
  disabled: boolean;
  resume: (json: string, target: SaveTarget, origin?: SavedRecord) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [usage, setUsage] = useState(0);
  const [name, setName] = useState("");
  const [draftsOnly, setDraftsOnly] = useState(false);
  const [changed, setChanged] = useState(false);
  useEffect(() => {
    const notify = (event: StorageEvent) => {
      if (dialog.current?.open && (event.key === null || event.key.startsWith(questSaveKey + ".")))
        setChanged(true);
    };
    window.addEventListener("storage", notify);
    return () => window.removeEventListener("storage", notify);
  }, []);
  const [rows, setRows] = useState<Row[]>([]);
  const [automatic, setAutomatic] = useState(false);
  const [latest, setLatest] = useState<Row>();
  const [ending, setEnding] = useState<Row>();
  const [revision, setRevision] = useState(0);
  const home = !writeSlot;
  useEffect(() => {
    if (!home) return;
    let sequence = 0;
    const refresh = async () => {
      const current = ++sequence;
      try {
        const [row, last] = await Promise.all([
          latestRecovery(localStorage),
          latestEnding(localStorage),
        ]);
        if (current === sequence) {
          setLatest(row);
          setEnding(last);
        }
      } catch {
        if (current === sequence) setLatest(undefined);
      }
    };
    void refresh();
    window.addEventListener("storage", refresh);
    return () => {
      sequence++;
      window.removeEventListener("storage", refresh);
    };
  }, [home, revision]);
  const [confirm, setConfirm] = useState<{ op: "load" | "write" | "remove"; n: number }>();
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setNotice("");
    setConfirm(undefined);
    try {
      await fn();
    } catch (e) {
      setNotice(saveFailureMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const refreshRows = async (auto: boolean) => {
    setChanged(false);
    const records = await readRows(auto, localStorage);
    setUsage(localSaveUsage(localStorage));
    setRows(records);
  };
  const show = (auto: boolean) => {
    if (!dialog.current?.open) {
      dialog.current?.showModal();
      onOpenChange?.(true);
    }
    setAutomatic(auto);
    setRows([]);
    setDraftsOnly(false);
    void run(() => refreshRows(auto));
  };
  const write = (row: Row, n: number) =>
    run(async () => {
      if (!writeSlot || automatic) return;
      if (row.raw !== null && !(confirm?.op === "write" && confirm.n === n)) {
        setConfirm({ op: "write", n });
        return;
      }
      const check = guardLocalSave(localStorage, row.key, row.raw);
      check();
      await writeSlot(n, row.key, check, name.trim());
      await refreshRows(false);
      setName("");
      setNotice("已保存至存档位 " + n);
    });
  const remove = (row: Row, n: number) =>
    run(async () => {
      if (confirm?.op !== "remove" || confirm.n !== n) {
        setConfirm({ op: "remove", n });
        return;
      }
      removeDraft(localStorage, row.key, row.raw);
      onDraftRemoved?.();
      await refreshRows(true);
      setRevision((v) => v + 1);
      setNotice(
        row.key === activeDraftKey ? "已移除本页草稿，下一步将恢复自动保存。" : "已移除此草稿。",
      );
    });
  const load = (row: Row, n: number) =>
    run(async () => {
      if (writeSlot && !(confirm?.op === "load" && confirm.n === n)) {
        setConfirm({ op: "load", n });
        return;
      }
      if (!row.save) throw new Error("存档位为空");
      // 读取打开时实际预览的版本。在后台完成的轮换不能悄悄换成另一份档。
      await restore(row.save, slotTarget(row, n, automatic), origin(row));
      dialog.current?.close();
    });
  const pendingRow = confirm && rows[confirm.n - 1];
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        className={home ? "manage-saves" : undefined}
        title={home ? "手动存档、自动备份、快捷档与文件导入" : undefined}
        disabled={disabled}
        onClick={() => show(false)}
      >
        {home ? "存档管理" : "存档位"}
      </button>
      {home && ending?.save && (
        <button
          className="restore-latest ending-replay"
          type="button"
          disabled={disabled}
          title={ending.title}
          onClick={() => resume(ending.save!, "file")}
        >
          回看最近终局 · {ending.summary?.phase} <small>{ending.progress}</small>
        </button>
      )}
      {home && latest?.save && (
        <button
          className={
            latest.summary?.phase === "待确认战败"
              ? "resume-campaign lost-resume"
              : "resume-campaign"
          }
          type="button"
          disabled={disabled}
          title={latest.title}
          onClick={() => resume(latest.save!, slotTarget(latest, 1, true), origin(latest))}
        >
          <span>
            {latest.summary?.phase === "待确认战败"
              ? "查看战败结算"
              : ending?.save
                ? "继续战役存档"
                : "继续上次"}
          </span>
          {latest.summary && <span className="resume-stage">{latest.summary.phase}</span>}
          {latest.summary && (
            <small className="resume-task" title={latest.summary.context}>
              {latest.summary.task || latest.summary.act}
              {" · "}
              {latest.summary.quest}
            </small>
          )}
          {latest.progress && <small>{latest.progress}</small>}
        </button>
      )}
      <dialog
        className="quest-slots"
        aria-label="本机存档位"
        ref={dialog}
        onClose={() => {
          onOpenChange?.(false);
          setRows([]);
          setConfirm(undefined);
          setName("");
        }}
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
      >
        <header>
          <h2>{home ? "存档管理" : "本机存档位"}</h2>
          {homeTools}
          <button type="button" disabled={busy} onClick={() => dialog.current?.close()}>
            关闭
          </button>
        </header>
        <nav aria-label="存档类型">
          <button
            type="button"
            aria-pressed={!automatic}
            disabled={busy}
            onClick={() => show(false)}
          >
            手动存档
          </button>
          <button type="button" aria-pressed={automatic} disabled={busy} onClick={() => show(true)}>
            自动备份
          </button>
          <span className="slot-usage" title="所有本机存档的键与值按 UTF-8 估算，包含压缩副本">
            本机存档约 {Math.ceil(usage / 1024)} KiB
          </span>
        </nav>
        {changed && (
          <div className="slot-label">
            其他页面已更新存档，当前仍为打开时的版本。
            <button type="button" disabled={busy} onClick={() => show(automatic)}>
              刷新列表
            </button>
          </div>
        )}
        {!automatic && writeSlot && (
          <label className="slot-label">
            战役名称
            <input
              maxLength={24}
              value={name}
              disabled={busy}
              onChange={(e) => {
                setConfirm(undefined);
                setName(e.target.value);
              }}
              placeholder="选填，随本次手动存档保存"
            />
          </label>
        )}
        {automatic && (
          <label className="slot-label">
            <input
              type="checkbox"
              checked={draftsOnly}
              disabled={busy}
              onChange={(e) => {
                setConfirm(undefined);
                setDraftsOnly(e.target.checked);
              }}
            />
            只看草稿（{rows.filter((r) => isDraft(r.key)).length}）
          </label>
        )}
        <p>
          {automatic
            ? "保留最近三份已校验的节点备份。各标签页的草稿独立保存，读取时完整校验。"
            : "手动存档、快捷档和自动备份分别保存，互不覆盖。"}
        </p>
        {automatic &&
          !busy &&
          !notice &&
          (draftsOnly ? !rows.some((r) => isDraft(r.key)) : !rows.length) && (
            <p>{draftsOnly ? "本机还没有独立草稿。" : "本机还没有可恢复的进度。"}</p>
          )}
        {rows.map((row, i) => {
          const n = i + 1;
          const target = slotTarget(row, n, automatic);
          if (draftsOnly && target !== "draft") return null;
          return (
            <article
              key={row.key}
              data-source={target}
              data-empty={!row.save && !row.corrupt}
              data-corrupt={row.corrupt || undefined}
              data-confirm={confirm?.n === n ? confirm.op : undefined}
            >
              <b>
                {target === "draft" ? "草稿" : target === "auto" ? "备份" : "0" + n}
                {row.key === activeDraftKey && <small>本页使用中</small>}
              </b>
              <SlotDetail row={row} />
              <div className="slot-actions">
                {writeSlot && !automatic && (
                  <button
                    type="button"
                    data-slot-action="write"
                    disabled={busy}
                    onClick={() => void write(row, n)}
                  >
                    {confirm?.n === n && confirm.op === "write" ? "确认覆盖" : "写入"} {n}
                  </button>
                )}
                <button
                  type="button"
                  data-slot-action="load"
                  disabled={busy || !row.save}
                  title={
                    busy
                      ? "正在处理存档"
                      : row.corrupt
                        ? "记录损坏，无法读取"
                        : !row.save
                          ? "此存档位为空"
                          : row.progress
                  }
                  onClick={() => void load(row, n)}
                >
                  {confirm?.n === n && confirm.op === "load" ? "确认读取" : "读取"} {n}
                </button>
                {target === "draft" && (
                  <button
                    type="button"
                    data-slot-action="remove"
                    className="remove-draft"
                    disabled={busy}
                    onClick={() => void remove(row, n)}
                  >
                    {confirm?.n === n && confirm.op === "remove" ? "确认移除" : "移除草稿"}
                  </button>
                )}
              </div>
            </article>
          );
        })}
        <footer data-confirm={confirm?.op}>
          <p role="status">
            {pendingRow && confirm && (
              <span className="slot-target">
                <strong>
                  {automatic ? (isDraft(pendingRow.key) ? "草稿" : "备份") : "存档位"} {confirm.n}
                </strong>
                {pendingRow.name ||
                  pendingRow.summary?.quest ||
                  (pendingRow.corrupt ? "损坏的记录" : "")}
                {pendingRow.progress && <small>{pendingRow.progress}</small>}
              </span>
            )}
            {busy
              ? working
              : confirm
                ? confirm.op === "load"
                  ? "读取将替换当前未保存的进度。"
                  : confirm.op === "remove"
                    ? rows[confirm.n - 1]?.key === activeDraftKey
                      ? "移除本页草稿后，下一步才会重新保存。其他进度保留。"
                      : "将移除这份草稿，其他进度保留。"
                    : "再次确认将覆盖存档位 " + confirm.n + "，原记录将被替换。"
                : notice}
          </p>
          {confirm && (
            <button type="button" onClick={() => setConfirm(undefined)}>
              取消
            </button>
          )}
        </footer>
      </dialog>
    </>
  );
}
