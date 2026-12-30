import type { QuestSaveV2 } from "@ddbg/engine";

export const questSaveKey = "ddbg.core-quest.save.v1";
const prefix = "ddbg-gzip-v1:";

/** 在开始校验时记录当前值，保存或压缩期间其他页面另存、删除都不能被旧结果覆盖。 */
export function guardLocalSave(
  storage: Pick<Storage, "getItem">,
  key: string,
  original = storage.getItem(key),
) {
  return () => {
    if (storage.getItem(key) !== original)
      throw new Error(
        key === questSaveKey
          ? "保存期间快捷档已变化，原档未覆盖。请确认后重新保存。"
          : "此存档位已变化，请重新打开并确认。",
      );
  };
}

/** 快捷存档保留普通 JSON 兼容，额度不足再压缩。额外存档位优先压缩。 */
export async function writeLocalQuestSave(
  json: string,
  storage: Pick<Storage, "setItem"> = localStorage,
  key = questSaveKey,
  beforeWrite?: () => void,
) {
  if (key === questSaveKey || typeof CompressionStream === "undefined") {
    beforeWrite?.();
    try {
      storage.setItem(key, json);
      return;
    } catch (error) {
      if (
        typeof CompressionStream === "undefined" ||
        !error ||
        typeof error !== "object" ||
        !("name" in error) ||
        error.name !== "QuotaExceededError"
      )
        throw error;
    }
  }
  const buffer = await gzipQuestText(json);
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 32768)
    binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
  beforeWrite?.();
  storage.setItem(key, prefix + btoa(binary));
}

export async function decodeLocalQuestSave(raw: string): Promise<string> {
  if (!raw.startsWith(prefix)) return raw;
  const binary = atob(raw.slice(prefix.length));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Response(
    new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")),
  ).text();
}

export function gzipQuestText(json: string) {
  return new Response(
    new Blob([json]).stream().pipeThrough(new CompressionStream("gzip")),
  ).arrayBuffer();
}

/** 只还原传输格式，内容仍交回原版本入口进行全量检查。 */
export async function readQuestFile(file: File) {
  if (!file.name.toLowerCase().endsWith(".gz")) return file.text();
  if (typeof DecompressionStream === "undefined")
    throw new Error("浏览器无法读取压缩档，请先解压为 JSON 文件。");
  try {
    return await new Response(file.stream().pipeThrough(new DecompressionStream("gzip"))).text();
  } catch {
    throw new Error("压缩存档不完整或格式无效，未替换当前进度。");
  }
}

/** 在用户发起下载后释放 URL。网页不能保证文件已经写入用户的磁盘。 */
export function downloadQuestFile(save: QuestSaveV2, compressed?: ArrayBuffer) {
  const url = URL.createObjectURL(
    new Blob([compressed ?? JSON.stringify(save)], {
      type: compressed ? "application/gzip" : "application/json",
    }),
  );
  try {
    const link = document.createElement("a");
    link.href = url;
    link.download =
      `ddbg-quest-${save.start.seed}-${save.commands.length}.json` + (compressed ? ".gz" : "");
    link.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
