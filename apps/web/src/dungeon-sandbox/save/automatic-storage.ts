import { questSaveKey, writeLocalQuestSave } from "./quest-save-storage";

export const draftKey = questSaveKey + ".draft";
const autoKeys = [1, 2, 3].map((n) => questSaveKey + ".auto." + n);
type LocalSaves = Pick<Storage, "getItem" | "setItem">;
export type IndexedSaves = LocalSaves & Pick<Storage, "key" | "length">;
export type SavedRecord = { key: string; raw: string };

function* savedKeys(storage: IndexedSaves) {
  for (let n = 0; n < storage.length; n++) {
    const key = storage.key(n);
    if (key === questSaveKey || key?.startsWith(questSaveKey + ".")) yield key;
  }
}

export function automaticRecord(key: string) {
  return autoKeys.includes(key);
}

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

export function recoveries(storage: IndexedSaves) {
  const rows = automatic(storage).filter(({ raw }) => raw !== null);
  const shared = new Set(rows.map(({ raw }) => raw));
  // 保留旧版单草稿，同时列出共享节点已被轮换的页面副本。
  for (const key of savedKeys(storage)) {
    if (key !== draftKey && !key.startsWith(draftKey + ".")) continue;
    const copy = record(storage, key);
    if (copy.raw !== null && !shared.has(copy.raw)) rows.push(copy);
  }
  return rows.sort((a, b) => b.time - a.time);
}

/** 只计本项目实际存入的键和值。浏览器对本地存储的配额和计费方式各异。 */
export function localSaveUsage(storage: IndexedSaves) {
  let bytes = 0;
  const encoder = new TextEncoder();
  for (const key of savedKeys(storage))
    bytes += encoder.encode(key).length + encoder.encode(storage.getItem(key) ?? "").length;
  return bytes;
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
  onStored?: (record: SavedRecord) => void,
) {
  await writeLocalQuestSave(
    json,
    {
      setItem(_, compressed) {
        const slots = automatic(storage);
        const oldest = slots.find((slot) => !slot.raw) ?? slots.at(-1)!;
        const time = Math.max(now, slots[0]!.time + 1);
        assertCurrent();
        const raw = time + "|" + compressed;
        storage.setItem(oldest.key, raw);
        onStored?.({ key: oldest.key, raw });
      },
    },
    autoKeys[0],
  );
}

export function writeDraft(storage: LocalSaves, json: string, now = Date.now(), key = draftKey) {
  storage.setItem(key, now + "|" + json);
}
