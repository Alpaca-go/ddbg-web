import { useRef, useState } from "react";
import { questSaveKey, writeLocalQuestSave, decodeLocalQuestSave } from "./quest-save-storage";

const slots = [1, 2, 3];
const keyFor = (n: number) => questSaveKey + ".slot." + n;
type Slot = { title: string; save: unknown };
async function readSlot(n: number): Promise<Slot | undefined> {
  const raw = localStorage.getItem(keyFor(n));
  if (!raw) return;
  const slot = JSON.parse(await decodeLocalQuestSave(raw));
  if (!slot?.save || typeof slot.title !== "string") throw new Error("存档损坏，无法读取");
  return slot;
}
export function QuestSlots({
  create,
  restore,
  disabled,
}: {
  create: (() => Slot) | undefined;
  restore: (json: string) => Promise<void>;
  disabled: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [titles, setTitles] = useState<(string | undefined)[]>([]);
  const [confirm, setConfirm] = useState<{ op: "load" | "write"; n: number }>();
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>) => {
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
  const refresh = async () =>
    setTitles(
      await Promise.all(
        slots.map(async (n) => {
          try {
            return (await readSlot(n))?.title;
          } catch {
            return "无法读取";
          }
        }),
      ),
    );
  const write = (n: number) =>
    run(async () => {
      if (!create) return;
      if (localStorage.getItem(keyFor(n)) && !(confirm?.op === "write" && confirm.n === n)) {
        setConfirm({ op: "write", n });
        return;
      }
      await writeLocalQuestSave(JSON.stringify(create()), localStorage, keyFor(n));
      await refresh();
      setNotice("已保存至存档位 " + n);
    });
  const load = (n: number) =>
    run(async () => {
      if (create && !(confirm?.op === "load" && confirm.n === n)) {
        setConfirm({ op: "load", n });
        return;
      }
      const slot = await readSlot(n);
      if (!slot) throw new Error("存档位为空");
      await restore(JSON.stringify(slot.save));
      dialog.current?.close();
    });
  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          dialog.current?.showModal();
          void run(refresh);
        }}
      >
        存档位
      </button>
      <dialog className="quest-slots" aria-label="本机存档位" ref={dialog}>
        <header>
          <h2>本机存档位</h2>
          <button type="button" onClick={() => dialog.current?.close()}>
            关闭
          </button>
        </header>
        <p>三份独立进度。快捷保存与读取仍使用原来的本机存档。</p>
        {slots.map((n, i) => (
          <div key={n}>
            <b>{n}</b>
            <span>{titles[i] ?? "空存档"}</span>
            {create && (
              <button type="button" disabled={busy} onClick={() => void write(n)}>
                {confirm?.n === n && confirm.op === "write" ? "确认覆盖" : "写入"} {n}
              </button>
            )}
            <button type="button" disabled={busy || !titles[i]} onClick={() => void load(n)}>
              {confirm?.n === n && confirm.op === "load" ? "确认读取" : "读取"} {n}
            </button>
          </div>
        ))}
        <p role="status">
          {confirm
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
      </dialog>
    </>
  );
}
