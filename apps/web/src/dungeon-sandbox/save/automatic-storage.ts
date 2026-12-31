import {
  compressLocalQuestSave,
  questSaveKey,
  quotaExceeded,
  writeLocalQuestSave,
} from "./quest-save-storage";

// 仅保留最近一次正式完成的战役，不参与节点轮换或草稿清理。
export const endingKey = questSaveKey + ".ending";
export const draftKey = questSaveKey + ".draft";
const autoKeys = [1, 2, 3].map((n) => questSaveKey + ".auto." + n);
type LocalSaves = Pick<Storage, "getItem" | "setItem" | "key" | "length">;
export type SavedRecord = { key: string; raw: string };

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

export function latestEndingRecord(storage: LocalSaves) {
  return record(storage, endingKey);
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

const largeDraft = 64 * 1024;

/** pagehide 不能等待异步压缩。仅在原文放不下时，才延后首次写入。 */
export function writeRecoveryDraft(
  storage: LocalSaves,
  key: string,
  json: string,
  time: number,
  current: () => boolean,
  visible: boolean,
) {
  let raw: string;
  try {
    raw = writeDraft(storage, key, json, time);
  } catch (error) {
    if (!quotaExceeded(error) || typeof CompressionStream === "undefined") throw error;
    const original = storage.getItem(key);
    return compressLocalQuestSave(json).then((compressed) => {
      if (!current() || storage.getItem(key) !== original) return false;
      writeDraft(storage, key, compressed, time);
      return true;
    });
  }
  if (visible && raw.length > largeDraft)
    void compactDraft(storage, key, raw).catch(() => {
      // 已同步保留完整 JSON。压缩失败不影响读取。
    });
  return true;
}

/** 同步落盘后再尝试压缩。下一步、节点收起、手工删除均优先于迟到的压缩结果。 */
export async function compactDraft(storage: LocalSaves, key: string, raw: string) {
  if (typeof CompressionStream === "undefined") return;
  const prefix = raw.slice(0, raw.indexOf("|") + 1);
  const next = prefix + (await compressLocalQuestSave(raw.slice(prefix.length)));
  if (next.length < raw.length && storage.getItem(key) === raw) storage.setItem(key, next);
}

/** 只补压缩先前退出时留下的 JSON。共享节点的保护副本继续与节点逐字一致。 */
export async function compactStoredDrafts(storage: LocalSaves, active: () => boolean) {
  if (typeof CompressionStream === "undefined") return;
  for (const { key, raw, time, json } of recoveries(storage)) {
    if (!active()) return;
    if (!isDraft(key) || !time || !raw || raw.length <= largeDraft || !json?.startsWith("{"))
      continue;
    try {
      await compactDraft(storage, key, raw);
    } catch {
      // 此条保留原文，继续处理其他会话。
    }
  }
}

/** 首页首次绘制或从后台返回后逐份处理，页面隐藏时暂停。 */
export function scheduleDraftCompaction() {
  let stopped = false;
  let busy = false;
  let cancel: (() => void) | undefined;
  const active = () => !stopped && document.visibilityState !== "hidden";
  async function run() {
    if (!active() || busy) return;
    busy = true;
    try {
      await compactStoredDrafts(localStorage, active);
    } catch {
      // 无本机存储权限时仍可使用文件存档。
    } finally {
      busy = false;
    }
  }
  function schedule() {
    cancel?.();
    if (!active()) return;
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(run, { timeout: 1000 });
      cancel = () => cancelIdleCallback(id);
    } else {
      const timer = setTimeout(run, 100);
      cancel = () => clearTimeout(timer);
    }
  }
  schedule();
  document.addEventListener("visibilitychange", schedule);
  return () => {
    stopped = true;
    cancel?.();
    document.removeEventListener("visibilitychange", schedule);
  };
}

export function removeDraft(storage: Storage, key: string, raw: string | null) {
  if (!isDraft(key) || raw === null || storage.getItem(key) !== raw)
    throw new Error("草稿已变化，请重新查看后再移除。");
  storage.removeItem(key);
}
