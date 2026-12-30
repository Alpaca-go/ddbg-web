import { questSaveKey, writeLocalQuestSave } from "./quest-save-storage";

export const draftKey = questSaveKey + ".draft";
const autoKeys = [1, 2, 3].map((n) => questSaveKey + ".auto." + n);
type LocalSaves = Pick<Storage, "getItem" | "setItem" | "key" | "length">;
export type SavedRecord = { key: string; raw: string };

export function automaticRecord(key: string) {
  return autoKeys.includes(key);
}

export function isDraft(key: string) {
  return key === draftKey || key.startsWith(draftKey + ".");
}

// 每次开始或加载战役都使用新键。复制标签页也不会继承另一个页面的写权限。
export function newDraftKey() {
  return draftKey + "." + crypto.getRandomValues(new Uint32Array(4)).join("-");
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

export function recoveries(storage: LocalSaves) {
  const nodes = automatic(storage);
  const drafts = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key && isDraft(key)) drafts.push(record(storage, key));
  }
  // 当前页面留有同一份压缩节点。仅在共享节点仍逐字相同时折叠，不按种子或步数去重。
  return [...drafts.filter((draft) => !nodes.some((node) => node.raw === draft.raw)), ...nodes]
    .filter((entry) => entry.raw !== null)
    .sort((a, b) => b.time - a.time);
}

/** 只计本项目实际存入的键和值。浏览器对本地存储的配额和计费方式各异。 */
export function localSaveUsage(storage: LocalSaves) {
  let bytes = 0;
  const encoder = new TextEncoder();
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key && (key === questSaveKey || key.startsWith(questSaveKey + ".")))
      bytes += encoder.encode(key).length + encoder.encode(storage.getItem(key) ?? "").length;
  }
  return bytes;
}

export async function rotateAutomatic(
  storage: LocalSaves,
  json: string,
  assertCurrent: () => void,
  now = Date.now(),
  keepOlder?: (compressed: string) => void,
  onStored?: (record: SavedRecord) => void,
) {
  let rotated = false;
  await writeLocalQuestSave(
    json,
    {
      setItem(_, compressed) {
        const slots = automatic(storage);
        const oldest = slots.find((slot) => !slot.raw) ?? slots.at(-1)!;
        // 使用触发时刻，不能让尚在校验的旧节点排到更晚的草稿前面。
        let time = now;
        while (slots.some((slot) => slot.time === time)) time++;
        assertCurrent();
        // 另一页已写满三个更新的节点。旧节点只可留在原会话的草稿里。
        if (oldest.raw && oldest.time > time) {
          keepOlder?.(compressed);
          return;
        }
        const raw = time + "|" + compressed;
        storage.setItem(oldest.key, raw);
        rotated = true;
        onStored?.({ key: oldest.key, raw });
      },
    },
    autoKeys[0],
  );
  return rotated;
}

export function writeDraft(storage: LocalSaves, key: string, json: string, now = Date.now()) {
  const raw = now + "|" + json;
  storage.setItem(key, raw);
  return raw;
}

/** 同步落盘后再尝试压缩。下一步、节点收起、手工删除均优先于迟到的压缩结果。 */
export async function compactDraft(storage: LocalSaves, key: string, raw: string) {
  const prefix = raw.slice(0, raw.indexOf("|") + 1);
  await writeLocalQuestSave(
    raw.slice(prefix.length),
    {
      setItem(_, compressed) {
        const next = prefix + compressed;
        if (next.length < raw.length && storage.getItem(key) === raw) storage.setItem(key, next);
      },
    },
    key,
  );
}

export function removeDraft(storage: Storage, key: string, raw: string | null) {
  if (!isDraft(key) || raw === null || storage.getItem(key) !== raw)
    throw new Error("草稿已变化，请重新查看后再移除。");
  storage.removeItem(key);
}
