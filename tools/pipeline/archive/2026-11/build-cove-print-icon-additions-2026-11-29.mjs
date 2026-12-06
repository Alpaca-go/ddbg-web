import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import prettier from "prettier";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const dictPath = join(root, "packages/data/dictionary/icon-dictionary-v1.8.json");
const existingPath = join(root, "packages/data/dictionary/print-icon-additions.json");
const decisionsPath = join(
  root,
  "docs/archive/cove-icon-decisions/cove-icon-decisions-confirmed-2026-11-29.json",
);
const outputPath = existingPath;

const dictionary = JSON.parse(readFileSync(dictPath, "utf8"));
const existing = JSON.parse(readFileSync(existingPath, "utf8"));
const decisions = JSON.parse(readFileSync(decisionsPath, "utf8"));
const additionsById = new Map(existing.map((row) => [row.iconId, row]));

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

const SOURCE = "kyries_approved_proposal_2026-11-29";
const BASE_NOTES = "Cove 任务卡图标批次 2026-11-29（Kyries 已填审阈稿）";

function buildRow(iconId, templateIconId, key, stats, notes) {
  const template = templateForIcon(templateIconId);
  return {
    iconId,
    rank: 0,
    card_occurrences: stats.card_occurrences,
    occurrences: stats.occurrences,
    status: template.status,
    meaning_en: template.meaning_en,
    meaning_zh: template.meaning_zh,
    kind: template.kind,
    group: template.group,
    key: key ?? template.key,
    value: template.value,
    value_in_glyph: template.value_in_glyph,
    placeholder: `{icon:${iconId}}`,
    source: SOURCE,
    categories: stats.categories,
    notes: notes ? `${BASE_NOTES}；${notes}` : BASE_NOTES,
    rulebook_refs: template.rulebook_refs ?? [],
    confidence: template.confidence ?? null,
    evidence: template.evidence ?? null,
    previous_status: null,
    previous_meaning_en: null,
    proposal: null,
  };
}

const batch = [];

for (const row of decisions.new_icon_standalone) {
  const stats = decisions.occurrence_stats[row.iconId];
  batch.push(buildRow(row.iconId, row.templateIconId, row.key, stats, row.meaning_note ?? null));
}

for (const row of decisions.merge_into_existing_key) {
  const stats = decisions.occurrence_stats[row.iconId];
  const target = row.mergeTargetIconId;
  batch.push(
    buildRow(
      row.iconId,
      row.mergeTargetIconId,
      row.key,
      stats,
      `merged_into=${target}（保留 Cove 印刷指纹，语义 key=${row.key}）`,
    ),
  );
}

for (const row of decisions.remap_merge_only) {
  const stats = decisions.occurrence_stats[row.iconId];
  batch.push(
    buildRow(
      row.iconId,
      row.templateIconId,
      templateForIcon(row.templateIconId).key,
      stats,
      row.meaning_note,
    ),
  );
}

const existingIds = new Set(existing.map((entry) => entry.iconId));
const newBatch = batch.filter((row) => !existingIds.has(row.iconId));
if (!newBatch.length) {
  console.log("No new Cove quest icon rows to append");
  process.exit(0);
}

let rank = Math.max(0, ...existing.map((entry) => entry.rank));
if (rank < dictionary.icons.length) rank = dictionary.icons.length;
for (const row of newBatch) {
  rank += 1;
  row.rank = rank;
}

const merged = [...existing, ...newBatch];
const json = await prettier.format(JSON.stringify(merged), {
  ...(await prettier.resolveConfig(outputPath)),
  filepath: outputPath,
});
writeFileSync(outputPath, json, "utf8");
console.log(
  `Appended ${newBatch.length} Cove quest icon rows (ranks ${newBatch[0]?.rank}–${newBatch.at(-1)?.rank})`,
);
