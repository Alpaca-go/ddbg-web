#!/usr/bin/env node
/**
 * Promote geometryVerified room tiles (Core + Weald + Cove + Warrens) → apps/web room-tile-print-art-map.json.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { basename, dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "../../..");

const coreGeometryPath = resolve(
  repoRoot,
  "packages/data/normalized/corebox/room_tile_geometry.json",
);
const EXTENSION_PACKS = ["weald", "cove", "warrens"];
const out = resolve(repoRoot, "apps/web/src/card-art/room-tile-print-art-map.json");

const FACE_DIR = "manual/room-tile-faces";

function sanitizeTileId(tileId) {
  return tileId.replace(/:/g, "-");
}

function coreFacePngRel(tileId) {
  return `${FACE_DIR}/${sanitizeTileId(tileId)}.png`;
}

function extensionFacePngRel(pdfRel, page) {
  const slug = pdfRel.replace(/\//g, "_").replace(/ /g, "_");
  return `png/${slug}_p${String(page).padStart(3, "0")}.png`;
}

const coreGeometry = JSON.parse(readFileSync(coreGeometryPath, "utf8"));
const coreTiles = coreGeometry.tiles
  .filter((t) => t.geometryVerified === true)
  .map((t) => ({
    tileId: t.id,
    name: t.name,
    facePngRel: coreFacePngRel(t.id),
    printPage: t.source.page,
    primaryPdf: t.source.file,
    face: t.source.face,
    matchMethod: "geometry_source_trim_page",
    reviewVerdict: "geometry_verified",
    areaIds: t.areas.map((a) => a.id),
  }));

const extensionTiles = [];
for (const pack of EXTENSION_PACKS) {
  const geometry = JSON.parse(
    readFileSync(
      resolve(repoRoot, `packages/data/normalized/extension/${pack}/room_tile_geometry.json`),
      "utf8",
    ),
  );
  for (const t of geometry.tiles.filter((tile) => tile.geometryVerified === true)) {
    extensionTiles.push({
      tileId: t.id,
      name: t.name,
      facePngRel: extensionFacePngRel(t.source.file, t.source.page),
      printPage: t.source.page,
      primaryPdf: basename(t.source.file),
      face: t.source.face,
      matchMethod: "geometry_source_trim_page",
      reviewVerdict: "geometry_verified",
      areaIds: t.areas.map((a) => a.id),
    });
  }
}

const tiles = [...coreTiles, ...extensionTiles];

const map = {
  schema: "ddbg.print-room-tile-art-map.v1",
  source: {
    geometry: "packages/data/normalized/corebox/room_tile_geometry.json",
    extensionGeometries: EXTENSION_PACKS.map(
      (pack) => `packages/data/normalized/extension/${pack}/room_tile_geometry.json`,
    ),
    tileCount: tiles.length,
    exportScript: "tools/pipeline/scripts/export-print-all.mjs",
    notes: [
      "facePngRel paths are relative to .cache/print-card-art/ (DDBG_PRINT_CARD_ART_CACHE).",
      "Core 25 tiles use manual/room-tile-faces/*.png; Weald 12 + Cove 12 + Warrens 12 use exported Wave 2 TILES PNGs.",
      "Battle UI uses whole TrimBox page only (no per-area crops in web).",
      "page/file/face come from approved room_tile_geometry sources.",
    ],
  },
  tiles,
  pendingConfirmation: [
    `Mapped: ${tiles.length} geometryVerified faces across Core (25), Weald (12), Cove (12), and Warrens (12).`,
    "PNG binaries gitignored; local cache required for battle underlay art.",
  ],
};

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(map, null, 2) + "\n", "utf8");
console.log(`Wrote ${tiles.length} tiles → ${relative(repoRoot, out).replaceAll("\\", "/")}`);
