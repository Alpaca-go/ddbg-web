#!/usr/bin/env node
/**
 * Promote Core exploration CSV + Weald/Cove/Warrens normalized quests → quest-print-art-map.json
 */
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { basename, dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  loadExplorationOkRows,
  backPdfFromFront,
  backPngRelFromFront,
} from "./lib/print-exploration-csv.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "../../..");

const CSV = "tools/pipeline/print-card-art/fixtures/print-exploration-review-ok-auto.csv";
const TRIM = { widthPt: 198.43, heightPt: 340.16 };
const EXTENSION_PACKS = ["weald", "cove", "warrens"];
const CORE_ENABLED_QUEST_IDS = Array.from(
  { length: 19 },
  (_, index) => `quest:p${String(index + 1).padStart(3, "0")}`,
);

function pngRelForPdfPage(pdfRel, page) {
  const slug = pdfRel.replace(/\//g, "_").replace(/ /g, "_");
  return `png/${slug}_p${String(page).padStart(3, "0")}.png`;
}

const allQuestRows = loadExplorationOkRows(repoRoot, CSV).filter((r) => r.category === "quest");
const rowsById = new Map(allQuestRows.map((r) => [r.engineId, r]));

for (const id of CORE_ENABLED_QUEST_IDS) {
  if (!rowsById.has(id)) {
    console.error(`Missing CSV row for ${id}`);
    process.exit(1);
  }
}
if (allQuestRows.length !== CORE_ENABLED_QUEST_IDS.length) {
  console.error(
    `Expected ${CORE_ENABLED_QUEST_IDS.length} quest rows in CSV, got ${allQuestRows.length}`,
  );
  process.exit(1);
}

const coreCards = CORE_ENABLED_QUEST_IDS.map((engineId) => {
  const r = rowsById.get(engineId);
  const page = Number(r.printPage);
  const idPage = Number(engineId.replace("quest:p", ""));
  if (idPage !== page) {
    console.error(`${engineId}: id page ${idPage} ≠ printPage ${page}`);
    process.exit(1);
  }
  return {
    id: engineId,
    name: r.name,
    status: "enabled",
    faces: {
      front: {
        pngRel: r.pngRel,
        printPage: page,
        primaryPdf: r.primaryPdf,
        cropMethod: "trimbox",
        textSnippet: r.name.replace(/ I$| II$| III$/, ""),
      },
      back: {
        pngRel: backPngRelFromFront(r.pngRel),
        printPage: page,
        primaryPdf: backPdfFromFront(r.primaryPdf),
        cropMethod: "trimbox",
        textSnippet: r.name,
      },
    },
    matchMethod: r.matchMethod,
    reviewVerdict: r.verdict,
  };
});

const extensionCards = [];
for (const pack of EXTENSION_PACKS) {
  const levelOne = JSON.parse(
    readFileSync(
      resolve(repoRoot, `packages/data/normalized/extension/${pack}/quest_cards.json`),
      "utf8",
    ),
  );
  const higher = JSON.parse(
    readFileSync(
      resolve(repoRoot, `packages/data/normalized/extension/${pack}/higher_quests.json`),
      "utf8",
    ),
  );
  const all = [...levelOne.cards, ...higher.cards].sort((a, b) => a.source.page - b.source.page);
  for (const card of all) {
    const { front, back, page } = card.source;
    const backPdf = back ?? front.replace(/_FRONT\.pdf$/, "_BACK.pdf");
    extensionCards.push({
      id: card.id,
      name: card.name,
      status: "enabled",
      faces: {
        front: {
          pngRel: pngRelForPdfPage(front, page),
          printPage: page,
          primaryPdf: basename(front),
          cropMethod: "trimbox",
          textSnippet: card.name,
        },
        back: {
          pngRel: pngRelForPdfPage(backPdf, page),
          printPage: page,
          primaryPdf: basename(backPdf),
          cropMethod: "trimbox",
          textSnippet: card.name,
        },
      },
      matchMethod: "normalized_source_page",
      reviewVerdict: "ok",
    });
  }
}

const cards = [...coreCards, ...extensionCards];
const enabledQuestIds = cards.filter((c) => c.status === "enabled").map((c) => c.id);
const artOnlyQuestIds = cards.filter((c) => c.status === "art-only").map((c) => c.id);

const out = resolve(repoRoot, "apps/web/src/card-art/quest-print-art-map.json");
const map = {
  schema: "ddbg.print-quest-art-map.v1",
  source: {
    csv: CSV,
    extensionNormalized: EXTENSION_PACKS.flatMap((pack) => [
      `packages/data/normalized/extension/${pack}/quest_cards.json`,
      `packages/data/normalized/extension/${pack}/higher_quests.json`,
    ]),
    geometry: "Full-page TrimBox 198.43×340.16pt",
    trimBoxPt: TRIM,
    exportScript: "tools/pipeline/scripts/export-print-all.mjs",
    enabledQuestIds,
    artOnlyQuestIds,
    reviewedAt: "2026-12-13",
    notes: [
      "Core 19 + Weald 15 + Cove 15 + Warrens 15 = 64 quest print pages mapped in one unified catalog.",
      "pngRel paths are relative to .cache/print-card-art/ after export-print-card-art.mjs.",
    ],
  },
  cards,
  pendingConfirmation: [],
};

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(map, null, 2) + "\n", "utf8");
console.log(
  `Wrote ${cards.length} quest cards (${enabledQuestIds.length} enabled, ${artOnlyQuestIds.length} art-only) → ${relative(repoRoot, out).replaceAll("\\", "/")}`,
);
