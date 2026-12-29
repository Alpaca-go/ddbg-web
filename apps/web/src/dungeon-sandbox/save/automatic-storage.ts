import { questSaveKey, writeLocalQuestSave } from "./quest-save-storage";

export const draftKey = questSaveKey + ".draft";
const autoKeys = [1, 2, 3].map((n) => questSaveKey + ".auto." + n);
type LocalSaves = Pick<Storage, "getItem" | "setItem">;

// 时间与内容一次写入同一条记录。轮换时不解压其他长档，也无需搬移或删除旧档。
function record(storage: LocalSaves, key: string) {
  const raw = storage.getItem(key);
  const separator = raw?.indexOf("|") ?? -1;
  const time = separator > 0 && separator < 18 ? Number(raw!.slice(0, separator)) : 0;
  return {
    key,
    raw,
    time: Number.isSafeInteger(time) && time > 0 ? time : 0,
    json: raw?.slice(separator + 1),
  };
}

function automatic(storage: LocalSaves) {
  return autoKeys.map((key) => record(storage, key)).sort((a, b) => b.time - a.time);
}

export function recoveries(storage: LocalSaves) {
  return [...automatic(storage), record(storage, draftKey)]
    .filter((entry) => entry.raw !== null)
    .sort((a, b) => b.time - a.time);
}

export function hasRecovery() {
  try {
    return recoveries(localStorage).length > 0;
  } catch {
    return false;
  }
}

export async function rotateAutomatic(
  storage: LocalSaves,
  json: string,
  assertCurrent: () => void,
  now = Date.now(),
) {
  await writeLocalQuestSave(
    json,
    {
      setItem(_, compressed) {
        const slots = automatic(storage);
        const oldest = slots.find((slot) => !slot.raw) ?? slots.at(-1)!;
        const time = Math.max(now, slots[0]!.time + 1);
        assertCurrent();
        storage.setItem(oldest.key, time + "|" + compressed);
      },
    },
    autoKeys[0],
  );
}

export function writeDraft(storage: LocalSaves, json: string, now = Date.now()) {
  storage.setItem(draftKey, now + "|" + json);
}
