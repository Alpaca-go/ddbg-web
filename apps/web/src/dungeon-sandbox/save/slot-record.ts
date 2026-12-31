import type { SlotSummary } from "./save-summary";
import { heroTitles } from "../../shared/hero-name";
import { questSaveKey, decodeLocalQuestSave } from "./quest-save-storage";
import { isDraft, recoveries, latestEndingRecord } from "./automatic-storage";

export type Row = {
  key: string;
  raw: string | null;
  title?: string;
  name?: string;
  progress?: string;
  summary?: SlotSummary;
  save?: string;
  corrupt?: boolean;
};

// 只接受可直接展示的字段。旧存档位没有摘要也可读取。摘要从不参与回放。
function validSummary(summary: SlotSummary | undefined): summary is SlotSummary {
  return (
    !!summary &&
    [summary.mode, summary.act, summary.packs, summary.quest, summary.phase].every(
      (s) => typeof s === "string" && s.length <= 160,
    ) &&
    (summary.task === undefined ||
      (typeof summary.task === "string" && summary.task.length <= 100)) &&
    (summary.context === undefined ||
      (typeof summary.context === "string" && summary.context.length <= 160)) &&
    Number.isFinite(summary.gold) &&
    Array.isArray(summary.party) &&
    summary.party.length <= 4 &&
    summary.party.every(
      (hero) =>
        hero &&
        typeof hero.name === "string" &&
        Object.hasOwn(heroTitles, hero.name) &&
        typeof hero.dead === "boolean" &&
        (hero.life === undefined || Number.isFinite(hero.life)) &&
        [hero.wounds, hero.stress].every(Number.isFinite),
    )
  );
}

async function parseSlot(
  key: string,
  raw: string | null,
  encoded: string | null | undefined,
): Promise<Row> {
  if (raw === null) return { key, raw };
  try {
    const slot = JSON.parse(await decodeLocalQuestSave(encoded ?? ""));
    if (!slot?.save || typeof slot.title !== "string") throw new Error();
    return {
      key,
      raw,
      title: slot.title.slice(0, 160),
      ...(typeof slot.name === "string" ? { name: slot.name.trim().slice(0, 24) } : {}),
      ...(Number.isSafeInteger(slot.save.start?.seed) && Array.isArray(slot.save.commands)
        ? {
            progress: "种子 " + slot.save.start.seed + " · 第 " + slot.save.commands.length + " 步",
          }
        : {}),
      summary: validSummary(slot.summary) ? slot.summary : undefined,
      save: JSON.stringify(slot.save),
    };
  } catch {
    return { key, raw, corrupt: true };
  }
}

export async function latestEnding(storage: Parameters<typeof recoveries>[0]) {
  const { key, raw, json } = latestEndingRecord(storage);
  if (raw !== null) return parseSlot(key, raw, json);
}
export async function latestRecovery(storage: Parameters<typeof recoveries>[0]) {
  const latest = recoveries(storage)[0];
  return latest && parseSlot(latest.key, latest.raw, latest.json);
}

export function readRows(automatic: boolean, storage: Parameters<typeof recoveries>[0]) {
  if (automatic)
    return Promise.all(recoveries(storage).map(({ key, raw, json }) => parseSlot(key, raw, json)));
  return Promise.all(
    [1, 2, 3].map((n) => {
      const key = questSaveKey + ".slot." + n;
      const raw = storage.getItem(key);
      return parseSlot(key, raw, raw);
    }),
  );
}

export function slotTarget(row: Row, n: number, automatic: boolean) {
  return automatic ? (isDraft(row.key) ? "draft" : "auto") : n;
}
