import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import prettier from "prettier";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const dictPath = join(root, "packages/data/dictionary/icon-dictionary-v1.8.json");
const existingPath = join(root, "packages/data/dictionary/print-icon-additions.json");
const landingPath = join(
  root,
  "docs/archive/cove-icon-decisions/cove-icon-decisions-confirmed-2026-11-29-t59u.json",
);
const outputPath = existingPath;

const dictionary = JSON.parse(readFileSync(dictPath, "utf8"));
const existing = JSON.parse(readFileSync(existingPath, "utf8"));
const landing = JSON.parse(readFileSync(landingPath, "utf8"));
const additionsById = new Map(existing.map((row) => [row.iconId, row]));

const FORBIDDEN_TEMPLATES = new Set(["5281dfacce", "1154a8a4d4"]);
const SOURCE = "kyries_approved_proposal_2026-11-29";
const BASE_NOTES = "Cove 任务卡图标第二批 2026-11-29（Kyries t59u）";

function iconById(iconId) {
  return (
    dictionary.icons.find((icon) => icon.iconId === iconId) ?? additionsById.get(iconId) ?? null
  );
}

function templateForIcon(iconId) {
  const icon = iconById(iconId);
  if (!icon) throw new Error(`missing template icon ${iconId}`);
  return icon;
}

const land = landing.land;
const occurrenceStats = landing.occurrence_stats;
if (land.length !== 114) throw new Error(`expected 114 land rows, got ${land.length}`);
if (!occurrenceStats || Object.keys(occurrenceStats).length !== 114) {
  throw new Error("handoff missing occurrence_stats for all 114 iconIds");
}

function formatNotes(row) {
  const parts = [BASE_NOTES];
  if (row.label) parts.push(`清单 ${row.label}`);
  const skip = row.do_not_fingerprint_merge ?? [];
  if (skip.length) {
    parts.push(`不并入指纹：${skip.join("、")}`);
  }
  if (row.label === "B1" && row.iconId === "67dc216fc3") {
    parts.push(
      "奇物房间 room_type；模板 v1.8 Curio Room `e6bfc7f0e2`；不写 merged_into；不改动 #846 中 `7608a63135`→`67dc216fc3` 既有 remap",
    );
  }
  const stats = occurrenceStats[row.iconId];
  if (stats.occurrences === 0) {
    parts.push("occurrence 未在仓库 extract 命中（多为 Cove quest 等待 raw）");
  }
  return parts.join("；");
}

const batch = [];
for (const row of land) {
  if (FORBIDDEN_TEMPLATES.has(row.primary_template)) {
    throw new Error(`forbidden template ${row.primary_template} for ${row.iconId}`);
  }
  const template = templateForIcon(row.primary_template);
  const stats = occurrenceStats[row.iconId];
  if (!stats) throw new Error(`missing occurrence_stats for ${row.iconId}`);
  if (stats.occurrences < stats.card_occurrences) {
    throw new Error(`invalid stats for ${row.iconId}`);
  }
  batch.push({
    iconId: row.iconId,
    rank: 0,
    card_occurrences: stats.card_occurrences,
    occurrences: stats.occurrences,
    status: template.status,
    meaning_en: template.meaning_en,
    meaning_zh: template.meaning_zh,
    kind: template.kind,
    group: template.group,
    key: row.key,
    value: template.value,
    value_in_glyph: template.value_in_glyph,
    placeholder: `{icon:${row.iconId}}`,
    source: SOURCE,
    categories: stats.categories ?? "",
    notes: formatNotes(row),
    rulebook_refs: template.rulebook_refs ?? [],
    confidence: template.confidence ?? null,
    evidence: template.evidence ?? null,
    previous_status: null,
    previous_meaning_en: null,
    proposal: null,
  });
}

const existingIds = new Set(existing.map((entry) => entry.iconId));
const overlap = batch.filter((row) => existingIds.has(row.iconId));
if (overlap.length) {
  throw new Error(`batch overlaps existing additions: ${overlap.map((r) => r.iconId).join(", ")}`);
}

for (const row of batch) {
  if (row.notes.includes("merged_into=")) {
    throw new Error(`t59u batch must not write merged_into: ${row.iconId}`);
  }
}

let rank = Math.max(0, ...existing.map((entry) => entry.rank));
for (const row of batch) {
  rank += 1;
  row.rank = rank;
}

const expectedStart = landing.base?.next_rank_start_expected ?? 1098;
if (batch[0].rank !== expectedStart) {
  throw new Error(`expected first rank ${expectedStart}, got ${batch[0].rank}`);
}
if (batch.length !== 114) throw new Error(`expected 114 new rows`);

const merged = [...existing, ...batch];
const json = await prettier.format(JSON.stringify(merged), {
  ...(await prettier.resolveConfig(outputPath)),
  filepath: outputPath,
});
writeFileSync(outputPath, json, "utf8");
console.log(
  `Appended ${batch.length} Cove t59u rows (ranks ${batch[0].rank}–${batch.at(-1).rank}); zero-occurrence: ${batch.filter((r) => r.occurrences === 0).length}`,
);
