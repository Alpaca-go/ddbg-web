#!/usr/bin/env node
/**
 * Promote Core reviewed print monster CSV + Weald/Cove/Warrens extracted monster decks → apps/web monster-print-art-map.json.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { basename, dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "../../..");
const EXTENSION_PACKS = ["weald", "cove", "warrens"];

function parseArgs(argv) {
  let csv = resolve(
    repoRoot,
    "tools/pipeline/print-card-art/fixtures/print-monster-review-ok-fixed-p021.csv",
  );
  let out = resolve(repoRoot, "apps/web/src/card-art/monster-print-art-map.json");
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === "--csv" && argv[i + 1]) csv = resolve(repoRoot, argv[++i]);
    else if (argv[i] === "--out" && argv[i + 1]) out = resolve(repoRoot, argv[++i]);
  }
  return { csv, out };
}

function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/);
  const header = lines[0].split(",");
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",");
    const row = {};
    header.forEach((h, j) => {
      row[h] = cols[j] ?? "";
    });
    rows.push(row);
  }
  return rows;
}

function pngRelForPdfPage(pdfRel, page) {
  const slug = pdfRel.replace(/\//g, "_").replace(/ /g, "_");
  return `png/${slug}_p${String(page).padStart(3, "0")}.png`;
}

function loadNormalizedIds(relPath) {
  const data = JSON.parse(readFileSync(resolve(repoRoot, relPath), "utf8"));
  return data.cards.map((c) => c.id);
}

/** Kyries 裁定：ADD_014 同名卡复用基础版印刷 PNG（仅怪物标记颜色小图标不同；不导 ADD PDF）。 */
const PRINT_MONSTER_ART_ALIASES = {
  "monster_medium:ADD_014:p001": "monster_medium:p106",
  "monster_medium:ADD_014:p003": "monster_medium:p109",
};

const { csv, out } = parseArgs(process.argv);
const rows = parseCsv(readFileSync(csv, "utf8")).filter((r) => r.verdict === "ok");
if (rows.length !== 72) {
  console.error(`Expected 72 verdict=ok core rows, got ${rows.length}`);
  process.exit(1);
}

const cardsFromCsv = rows.map((r) => ({
  id: r.engineId,
  name: r.name,
  level: Number(r.level),
  category: r.category,
  pngRel: r.chosenPng,
  printPage: Number(r.primaryPage),
  primaryPdf: r.primaryPdf,
  matchMethod: r.primaryMethod,
  reviewVerdict: r.verdict,
  reviewedAt: r.reviewedAt,
}));

const byId = new Map(cardsFromCsv.map((c) => [c.id, c]));
const aliasCards = [];
for (const [aliasId, baseId] of Object.entries(PRINT_MONSTER_ART_ALIASES)) {
  const base = byId.get(baseId);
  if (!base) {
    console.error(`Alias base id missing from CSV: ${baseId} (for ${aliasId})`);
    process.exit(1);
  }
  aliasCards.push({
    ...base,
    id: aliasId,
    matchMethod: `reuse-base:${baseId}`,
    reviewVerdict: "alias",
  });
}

const extensionCards = [];
for (const pack of EXTENSION_PACKS) {
  for (const category of ["monster_medium", "monster_large"]) {
    const raw = JSON.parse(
      readFileSync(
        resolve(repoRoot, `packages/data/extract/extension/${pack}/raw/${category}.json`),
        "utf8",
      ),
    );
    const parsed = JSON.parse(
      readFileSync(
        resolve(repoRoot, `packages/data/extract/extension/${pack}/parsed/${category}.json`),
        "utf8",
      ),
    );
    const parsedById = new Map(parsed.cards.map((c) => [c.id, c]));
    for (const card of raw.cards) {
      const front = card.faces.front;
      const meta = parsedById.get(card.id);
      const firstLine = (front.lines?.[0]?.text ?? "").replace(/\{icon:[^}]+\}/g, "").trim();
      const name = (meta?.name || firstLine || card.id).trim();
      const level = typeof meta?.level === "number" ? meta.level : 1;
      extensionCards.push({
        id: card.id,
        name,
        level,
        category,
        pngRel: pngRelForPdfPage(front.file, front.page),
        printPage: front.page,
        primaryPdf: basename(front.file, ".pdf"),
        matchMethod: "extract_source_page",
        reviewVerdict: "ok",
      });
    }
  }
}

const cards = [...cardsFromCsv, ...aliasCards, ...extensionCards];
const covered = new Set(cards.map((c) => c.id));
const uncoveredEngineIds = [
  ...loadNormalizedIds("packages/data/normalized/corebox/monster_medium.json"),
  ...loadNormalizedIds("packages/data/normalized/corebox/monster_large.json"),
  ...loadNormalizedIds("packages/data/normalized/extension/weald/monster_medium.json"),
  ...loadNormalizedIds("packages/data/normalized/extension/weald/monster_large.json"),
  ...loadNormalizedIds("packages/data/normalized/extension/weald/higher_monsters.json"),
  ...loadNormalizedIds("packages/data/normalized/extension/weald/pounder_companions.json"),
  ...loadNormalizedIds("packages/data/normalized/extension/weald/quest_exception_monsters.json"),
  ...loadNormalizedIds("packages/data/normalized/extension/cove/monster_medium.json"),
  ...loadNormalizedIds("packages/data/normalized/extension/cove/monster_large.json"),
  ...loadNormalizedIds("packages/data/normalized/extension/cove/monster_medium_higher.json"),
  ...loadNormalizedIds("packages/data/normalized/extension/cove/monster_large_higher.json"),
  ...loadNormalizedIds("packages/data/normalized/extension/cove/boss_combat_cards.json"),
  ...loadNormalizedIds("packages/data/normalized/extension/warrens/monster_medium.json"),
  ...loadNormalizedIds("packages/data/normalized/extension/warrens/monster_large.json"),
].filter((id) => !covered.has(id));

const map = {
  schema: "ddbg.print-monster-art-map.v1",
  source: {
    csv: relative(repoRoot, csv).replaceAll("\\", "/"),
    extensionPacks: EXTENSION_PACKS,
    verdictFilter: "ok",
    rowCount: cards.length,
    notes: [
      "Core 74 monsters (72 reviewed CSV + 2 ADD_014 aliases) + Weald 29 + Cove 25 + Warrens 31 = 159 monster/boss combat faces.",
      "pngRel paths are relative to .cache/print-card-art/ after export-print-card-art.mjs.",
      "Monster UI uses print PNG only (no TTS fallback); see resolve-print-monster-art.ts.",
      "raster uses TrimBox / 3 mm bleed from print pipeline; no invented crop in UI.",
    ],
    reviewedCsvRowCount: cardsFromCsv.length,
    aliasRowCount: aliasCards.length,
    extensionRowCount: extensionCards.length,
  },
  cards,
  uncoveredEngineIds,
  pendingConfirmation: uncoveredEngineIds.length
    ? [`${uncoveredEngineIds.length} normalized monster id(s) not covered by print map.`]
    : [],
};

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(map, null, 2) + "\n", "utf8");
console.log(`Wrote ${cards.length} cards → ${relative(repoRoot, out).replaceAll("\\", "/")}`);
if (uncoveredEngineIds.length) {
  console.log("Uncovered:", uncoveredEngineIds.join(", "));
}
