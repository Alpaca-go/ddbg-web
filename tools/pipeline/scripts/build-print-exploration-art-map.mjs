#!/usr/bin/env node
/**
 * Promote Core exploration CSV + Weald/Cove/Warrens rooms & Stygian rooms → apps/web exploration-print-art-map.json.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { basename, dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseCsv } from "./lib/print-exploration-csv.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "../../..");
const EXTENSION_PACKS = ["weald", "cove", "warrens"];

function parseArgs(argv) {
  let csv = resolve(
    repoRoot,
    "tools/pipeline/print-card-art/fixtures/print-exploration-review-ok-auto.csv",
  );
  let out = resolve(repoRoot, "apps/web/src/card-art/exploration-print-art-map.json");
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === "--csv" && argv[i + 1]) csv = resolve(repoRoot, argv[++i]);
    else if (argv[i] === "--out" && argv[i + 1]) out = resolve(repoRoot, argv[++i]);
  }
  return { csv, out };
}

function pngRelForPdfPage(pdfRel, page) {
  const slug = pdfRel.replace(/\//g, "_").replace(/ /g, "_");
  return `png/${slug}_p${String(page).padStart(3, "0")}.png`;
}

function loadCoreRoomMeta() {
  const path = resolve(repoRoot, "packages/data/normalized/corebox/room.json");
  const data = JSON.parse(readFileSync(path, "utf8"));
  return new Map(data.cards.map((card) => [card.source.page, card]));
}

const { csv, out } = parseArgs(process.argv);
const legacyQuestArtIds = new Set([
  "quest:p001",
  "quest:p002",
  "quest:p003",
  "quest:p007",
  "quest:p008",
]);
const rows = parseCsv(readFileSync(csv, "utf8")).filter(
  (row) =>
    row.verdict === "ok" && (row.category !== "quest" || legacyQuestArtIds.has(row.engineId)),
);
if (rows.length !== 106) {
  throw new Error(`Expected 106 core exploration rows, got ${rows.length}`);
}

const coreRooms = loadCoreRoomMeta();

const coreCards = rows.map((r) => {
  const card = {
    id: r.engineId,
    name: r.name,
    category: r.category,
    pngRel: r.pngRel,
    printPage: Number(r.printPage),
    primaryPdf: r.primaryPdf,
    matchMethod: r.matchMethod,
    reviewVerdict: r.verdict,
  };
  if (r.category === "room") {
    const room = coreRooms.get(card.printPage);
    if (!room || room.name !== card.name || basename(room.source.front) !== card.primaryPdf) {
      throw new Error(`Room art row does not match the room catalog: ${r.engineId}`);
    }
    card.id = room.id;
    if (room.location === "ruins") card.boss = room.boss;
  }
  return card;
});

const extensionCards = [];
for (const pack of EXTENSION_PACKS) {
  const roomFile = JSON.parse(
    readFileSync(resolve(repoRoot, `packages/data/normalized/extension/${pack}/room.json`), "utf8"),
  );
  for (const room of roomFile.cards) {
    extensionCards.push({
      id: room.id,
      name: room.name,
      category: "room",
      pngRel: pngRelForPdfPage(room.source.front, room.source.page),
      printPage: room.source.page,
      primaryPdf: basename(room.source.front),
      matchMethod: "normalized_source_page",
      reviewVerdict: "ok",
      boss: room.boss,
    });
  }
  const stygianFile = JSON.parse(
    readFileSync(
      resolve(repoRoot, `packages/data/normalized/extension/${pack}/stygian_rooms.json`),
      "utf8",
    ),
  );
  for (const stygian of stygianFile.cards) {
    extensionCards.push({
      id: stygian.id,
      name: stygian.name,
      category: "stygian_room",
      pngRel: pngRelForPdfPage(stygian.source.front, stygian.source.page),
      printPage: stygian.source.page,
      primaryPdf: basename(stygian.source.front),
      matchMethod: "normalized_source_page",
      reviewVerdict: "ok",
    });
  }
}

const cards = [...coreCards, ...extensionCards];
const uiCategories = new Set(["room", "quest_map"]);
const uiCardCount = cards.filter((c) => uiCategories.has(c.category)).length;
if (uiCardCount !== 75) {
  console.error(
    `Expected 75 UI room+quest_map cards (61 rooms + 14 quest_maps), got ${uiCardCount}`,
  );
  process.exit(1);
}

const map = {
  schema: "ddbg.print-exploration-art-map.v1",
  source: {
    csv: relative(repoRoot, csv).replaceAll("\\", "/"),
    extensionNormalized: EXTENSION_PACKS.flatMap((pack) => [
      `packages/data/normalized/extension/${pack}/room.json`,
      `packages/data/normalized/extension/${pack}/stygian_rooms.json`,
    ]),
    verdictFilter: "ok",
    rowCount: cards.length,
    uiCardCount,
    reviewedAt: "2026-12-13",
    notes: [
      "Core 106 rows (CSV) + Weald / Cove / Warrens 36 rooms + 27 Stygian rooms.",
      "pngRel paths are relative to .cache/print-card-art/ after export-print-card-art.mjs.",
      "Room cards + QuestMap UI use print PNG only (no TTS fallback); see resolve-exploration-art.ts.",
      "room_token: per-kind PNG via export_room_tokens.py + room-token-print-art-map.json.",
      "curio / trinket / quest UI uses dedicated print art maps (see docs/print-card-art-local.md).",
    ],
  },
  cards,
  pendingConfirmation: [
    "room_token per-kind PNG: see room-token-print-art-map.json.",
    "Battle Room Tile faces: see room-tile-print-art-map.json.",
    "QuestMap 边绑定 corridor_layout_bindings.json review=pending；核心盒无走廊板块。",
  ],
};

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(map, null, 2) + "\n", "utf8");
console.log(
  `Wrote ${cards.length} cards (${uiCardCount} UI) → ${relative(repoRoot, out).replaceAll("\\", "/")}`,
);
