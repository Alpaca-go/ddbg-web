import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import prettier from "prettier";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const dictPath = join(root, "packages/data/dictionary/icon-dictionary-v1.8.json");
const existingPath = join(root, "packages/data/dictionary/print-icon-additions.json");
const landingPath = join(
  root,
  "docs/archive/cove-icon-decisions/cove-icon-decisions-confirmed-2026-11-29-t62u.json",
);
const outputPath = existingPath;

const dictionary = JSON.parse(readFileSync(dictPath, "utf8"));
const existing = JSON.parse(readFileSync(existingPath, "utf8"));
const landing = JSON.parse(readFileSync(landingPath, "utf8"));
const additionsById = new Map(existing.map((row) => [row.iconId, row]));

const FORBIDDEN_TEMPLATES = new Set(landing.constraints?.forbidden_templates ?? []);
const SOURCE = "kyries_approved_proposal_2026-11-29";
const BASE_NOTES = "Cove 第二批未决图标 2026-11-29（Kyries t62u）";
const LIFE_NO_GLYPH_TEMPLATE = "9534ad5184";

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

function resolveTemplate(row) {
  const templateId = row.primary_template ?? row.semantic_template_iconId ?? null;
  if (templateId) {
    if (FORBIDDEN_TEMPLATES.has(templateId)) {
      throw new Error(`forbidden template ${templateId} for ${row.iconId}`);
    }
    return templateForIcon(templateId);
  }
  if (row.key === "life") {
    return templateForIcon(LIFE_NO_GLYPH_TEMPLATE);
  }
  throw new Error(`no template for ${row.iconId} (${row.label})`);
}

const land = landing.land;
const occurrenceStats = landing.occurrence_stats;
if (land.length !== 17) throw new Error(`expected 17 land rows, got ${land.length}`);
if (!occurrenceStats || Object.keys(occurrenceStats).length !== 17) {
  throw new Error("handoff missing occurrence_stats for all 17 iconIds");
}

function formatNotes(row) {
  const parts = [BASE_NOTES];
  if (row.label) parts.push(`清单 ${row.label}`);
  if (row.board) parts.push(`board ${row.board}`);
  const skip = row.do_not_fingerprint_merge ?? [];
  if (skip.length) {
    parts.push(`不并入指纹：${skip.join("、")}`);
  }
  if (row.note) parts.push(row.note);
  if (row.value_pips != null) parts.push(`${row.value_pips} 点容量`);
  const stats = occurrenceStats[row.iconId];
  if (stats.occurrences === 0) {
    parts.push("occurrence 未在仓库 extract 命中（多为 Cove quest 等待 raw）");
  }
  return parts.join("；");
}

const batch = [];
for (const row of land) {
  const template = resolveTemplate(row);
  if (row.key === "life" && template.value_in_glyph) {
    throw new Error(`life template must not be value_in_glyph for ${row.iconId}`);
  }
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
    categories:
      stats.categories && stats.categories.length > 0 ? stats.categories : "pending_extract:0",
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
    throw new Error(`t62u batch must not write merged_into: ${row.iconId}`);
  }
  if (row.merged_into != null) {
    throw new Error(`t62u batch must not set merged_into field: ${row.iconId}`);
  }
}

const maxExistingRank = Math.max(...existing.map((entry) => entry.rank));
if (maxExistingRank !== 1211) {
  throw new Error(`expected max existing rank 1211, got ${maxExistingRank}`);
}

let rank = maxExistingRank;
for (const row of batch) {
  rank += 1;
  row.rank = rank;
}

const expectedStart = landing.base?.next_rank_start_expected ?? 1212;
if (batch[0].rank !== expectedStart) {
  throw new Error(`expected first rank ${expectedStart}, got ${batch[0].rank}`);
}
if (batch.length !== 17) throw new Error(`expected 17 new rows`);
if (batch.at(-1).rank !== 1228) {
  throw new Error(`expected last rank 1228, got ${batch.at(-1).rank}`);
}

const merged = [...existing, ...batch];
const json = await prettier.format(JSON.stringify(merged), {
  ...(await prettier.resolveConfig(outputPath)),
  filepath: outputPath,
});
writeFileSync(outputPath, json, "utf8");
console.log(
  `Appended ${batch.length} Cove t62u rows (ranks ${batch[0].rank}–${batch.at(-1).rank}); zero-occurrence: ${batch.filter((r) => r.occurrences === 0).length}`,
);
