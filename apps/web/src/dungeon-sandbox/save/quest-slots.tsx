import { guardLocalSave } from "./quest-save-storage";
import { useRef, useState } from "react";
import type { FormalHeroName } from "@ddbg/engine";
import { HeroPortrait } from "../../card-art/hero-portrait";
import { heroTitles } from "../../shared/hero-name";
import { hasRecovery } from "./automatic-storage";
import type { SaveTarget } from "./save-mark";
import { readRows, slotTarget, type Row } from "./slot-record";
import "./quest-slots.css";

function SlotDetail({ row }: { row: Row }) {
  const s = row.summary;
  return (
    <div className="slot-info">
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
            {s.mode} · {s.packs} · {s.gold} 金
          </div>
          <ol aria-label="保存时队伍">
            {s.party.map((hero, i) => {
              const name = hero.name as FormalHeroName;
              return (
                <li key={i} data-dead={hero.dead}>
                  <HeroPortrait name={name} key={name} />
                  <span>
                    {heroTitles[name]}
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
  writeSlot,
  restore,
  disabled,
}: {
  writeSlot: ((n: number, key: string, check: () => void) => Promise<void>) | undefined;
  restore: (json: string, target: SaveTarget) => Promise<void>;
  disabled: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [automatic, setAutomatic] = useState(false);
  const [recoverable] = useState(() => !writeSlot && hasRecovery());
  const [confirm, setConfirm] = useState<{ op: "load" | "write"; n: number }>();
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
      setNotice(e instanceof Error ? e.message : "存档操作失败，原进度保持不变");
    } finally {
      setBusy(false);
    }
  };
  const show = (auto: boolean) => {
    if (!dialog.current?.open) dialog.current?.showModal();
    setAutomatic(auto);
    setRows([]);
    void run(async () => setRows(await readRows(auto, localStorage)));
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
      await writeSlot(n, row.key, check);
      setRows(await readRows(false, localStorage));
      setNotice("已保存至存档位 " + n);
    });
  const load = (row: Row, n: number) =>
    run(async () => {
      if (writeSlot && !(confirm?.op === "load" && confirm.n === n)) {
        setConfirm({ op: "load", n });
        return;
      }
      if (!row.save) throw new Error("存档位为空");
      // 读取打开时实际预览的版本。在后台完成的轮换不能悄悄换成另一份档。
      await restore(row.save, slotTarget(row, n, automatic));
      dialog.current?.close();
    });
  return (
    <>
      <button type="button" disabled={disabled} onClick={() => show(false)}>
        存档位
      </button>
      {recoverable && (
        <button
          className="restore-latest"
          type="button"
          disabled={disabled}
          onClick={() => show(true)}
        >
          恢复进度
        </button>
      )}
      <dialog
        className="quest-slots"
        aria-label="本机存档位"
        ref={dialog}
        onClose={() => {
          setRows([]);
          setConfirm(undefined);
        }}
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
      >
        <header>
          <h2>本机存档位</h2>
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
        </nav>
        <p>
          {automatic
            ? "最近三次节点备份与一份临时草稿。草稿未经校验，读取时会完整回放。"
            : "手动存档、快捷档和自动备份分别保存，互不覆盖。"}
        </p>
        {automatic && !rows.length && !busy && !notice && <p>本机还没有可恢复的进度。</p>}
        {rows.map((row, i) => {
          const n = i + 1;
          const target = slotTarget(row, n, automatic);
          return (
            <article key={row.key} data-source={target}>
              <b>{target === "draft" ? "草稿" : target === "auto" ? "备份" : "0" + n}</b>
              <SlotDetail row={row} />
              <div className="slot-actions">
                {writeSlot && !automatic && (
                  <button type="button" disabled={busy} onClick={() => void write(row, n)}>
                    {confirm?.n === n && confirm.op === "write" ? "确认覆盖" : "写入"} {n}
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy || !row.save}
                  onClick={() => void load(row, n)}
                >
                  {confirm?.n === n && confirm.op === "load" ? "确认读取" : "读取"} {n}
                </button>
              </div>
            </article>
          );
        })}
        <footer>
          <p role="status">
            {busy
              ? "正在处理存档…"
              : confirm
                ? confirm.op === "load"
                  ? "读取将替换当前未保存的进度。"
                  : "再次确认将覆盖存档位 " + confirm.n + "。"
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
