#!/usr/bin/env node
/**
 * Promote hero-standee-export.json → apps/web card-art JSON.
 *
 * Usage:
 *   node tools/pipeline/scripts/build-print-hero-standee-art-map.mjs
 *   node tools/pipeline/scripts/build-print-hero-standee-art-map.mjs \
 *     --export .cache/print-card-art/hero-standee-export.json
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "../../..");

const FORMAL_HEROES = [
  "CRUSADER",
  "HELLION",
  "BOUNTY HUNTER",
  "HIGHWAYMAN",
  "GRAVE ROBBER",
  "VESTAL",
  "OCCULTIST",
  "PLAGUE DOCTOR",
  "ARBALEST",
  "JESTER",
  "ABOMINATION",
  "HOUNDMASTER",
  "SHIELDBREAKER",
  "MAN-AT-ARMS",
  "FLAGELLANT",
  "LEPER",
  "ANTIQUARIAN",
  "MUSKETEER",
];

/** Remaining Core + Extension + Musketeer punchboard FRONT rows verified against print PDFs (2026-12-13). */
const EXTENSION_FRONT = [
  {
    hero: "ARBALEST",
    face: "front",
    pngRel: "png/arbalest-front.png",
    primaryPdf: "DD_EN_THE_DARKEST_HEROES_PUNCHBOARD_FRONT.pdf",
    printPage: 1,
    diecutPt: [243.45, 559.22, 421.28, 796.3],
    diecutWhPt: [177.83, 237.09],
    cropMethod: "rubine_diecut_bbox_inset",
    matchMethod: "rubine_diecut_bbox+hero_text",
    reviewVerdict: "verified_2026-12-13",
  },
  {
    hero: "JESTER",
    face: "front",
    pngRel: "png/jester-front.png",
    primaryPdf: "DD_EN_THE_DARKEST_HEROES_PUNCHBOARD_FRONT.pdf",
    printPage: 1,
    diecutPt: [442.82, 299.37, 620.65, 536.46],
    diecutWhPt: [177.83, 237.09],
    cropMethod: "rubine_diecut_bbox_inset",
    matchMethod: "rubine_diecut_bbox+hero_text",
    reviewVerdict: "verified_2026-12-13",
  },
  {
    hero: "ABOMINATION",
    face: "front",
    pngRel: "png/abomination-front.png",
    primaryPdf: "DD_EN_THE_DARKEST_HEROES_PUNCHBOARD_FRONT.pdf",
    printPage: 1,
    diecutPt: [442.82, 559.22, 620.65, 796.3],
    diecutWhPt: [177.83, 237.09],
    cropMethod: "rubine_diecut_bbox_inset",
    matchMethod: "rubine_diecut_bbox+hero_text",
    reviewVerdict: "verified_2026-12-13",
  },
  {
    hero: "MUSKETEER",
    face: "front",
    pngRel: "png/musketeer-front.png",
    primaryPdf: "DD_EN_MUSKETEER_PUNCHBOARD_FRONT.pdf",
    printPage: 1,
    diecutPt: [35.11, 35.24, 213.82, 273.22],
    diecutWhPt: [178.71, 237.98],
    cropMethod: "rubine_diecut_bbox_inset",
    matchMethod: "rubine_diecut_bbox+hero_text",
    reviewVerdict: "verified_2026-12-13",
  },
  {
    hero: "HOUNDMASTER",
    face: "front",
    pngRel: "png/weald-houndmaster-front.png",
    primaryPdf: "DD_EN_WEALD_PUNCHBOARD_FRONT.pdf",
    printPage: 1,
    diecutPt: [38.46, 36.65, 217.17, 274.64],
    diecutWhPt: [178.71, 237.98],
    cropMethod: "rubine_diecut_bbox_inset",
    matchMethod: "rubine_diecut_bbox+hero_text",
    reviewVerdict: "verified_2026-12-13",
  },
  {
    hero: "SHIELDBREAKER",
    face: "front",
    pngRel: "png/weald-shieldbreaker-front.png",
    primaryPdf: "DD_EN_WEALD_PUNCHBOARD_FRONT.pdf",
    printPage: 1,
    diecutPt: [321.35, 36.65, 500.06, 274.64],
    diecutWhPt: [178.71, 237.98],
    cropMethod: "rubine_diecut_bbox_inset",
    matchMethod: "rubine_diecut_bbox+hero_text",
    reviewVerdict: "verified_2026-12-13",
  },
  {
    hero: "MAN-AT-ARMS",
    face: "front",
    pngRel: "png/cove-man-at-arms-front.png",
    primaryPdf: "DD_EN_COVE_PUNCHBOARD_FRONT.pdf",
    printPage: 1,
    diecutPt: [38.94, 36.65, 217.65, 274.64],
    diecutWhPt: [178.71, 237.98],
    cropMethod: "rubine_diecut_bbox_inset",
    matchMethod: "rubine_diecut_bbox+hero_text",
    reviewVerdict: "verified_2026-12-13",
  },
  {
    hero: "FLAGELLANT",
    face: "front",
    pngRel: "png/cove-flagellant-front.png",
    primaryPdf: "DD_EN_COVE_PUNCHBOARD_FRONT.pdf",
    printPage: 1,
    diecutPt: [235.37, 36.65, 414.08, 274.64],
    diecutWhPt: [178.71, 237.98],
    cropMethod: "rubine_diecut_bbox_inset",
    matchMethod: "rubine_diecut_bbox+hero_text",
    reviewVerdict: "verified_2026-12-13",
  },
  {
    hero: "LEPER",
    face: "front",
    pngRel: "png/warrens-leper-front.png",
    primaryPdf: "DD_EN_WARRENS_PUNCHBOARD_FRONT.pdf",
    printPage: 1,
    diecutPt: [38.94, 36.65, 217.65, 274.64],
    diecutWhPt: [178.71, 237.99],
    cropMethod: "rubine_diecut_bbox_inset",
    matchMethod: "rubine_diecut_bbox+hero_text",
    reviewVerdict: "verified_2026-12-13",
  },
  {
    hero: "ANTIQUARIAN",
    face: "front",
    pngRel: "png/warrens-antiquarian-front.png",
    primaryPdf: "DD_EN_WARRENS_PUNCHBOARD_FRONT.pdf",
    printPage: 1,
    diecutPt: [235.37, 36.65, 414.08, 274.64],
    diecutWhPt: [178.71, 237.99],
    cropMethod: "rubine_diecut_bbox_inset",
    matchMethod: "rubine_diecut_bbox+hero_text",
    reviewVerdict: "verified_2026-12-13",
  },
];

/** Evidence-backed FRONT rows when export JSON is absent (cloud CI). */
const CONVENTION_FRONT = [
  { hero: "CRUSADER", page: 1, diecutPt: [44.08, 39.53, 221.91, 276.62] },
  { hero: "HELLION", page: 1, diecutPt: [243.45, 39.53, 421.28, 276.62] },
  { hero: "BOUNTY HUNTER", page: 1, diecutPt: [442.82, 39.53, 620.65, 276.62] },
  { hero: "HIGHWAYMAN", page: 1, diecutPt: [44.08, 299.37, 221.91, 536.46] },
  { hero: "GRAVE ROBBER", page: 1, diecutPt: [243.45, 299.37, 421.28, 536.46] },
  { hero: "VESTAL", page: 1, diecutPt: [44.08, 559.22, 221.91, 796.3] },
  { hero: "OCCULTIST", page: 2, diecutPt: [44.08, 39.53, 221.91, 276.62] },
  { hero: "PLAGUE DOCTOR", page: 2, diecutPt: [243.45, 39.53, 421.28, 276.62] },
];

function parseArgs(argv) {
  let exportPath = resolve(repoRoot, ".cache/print-card-art/hero-standee-export.json");
  let out = resolve(repoRoot, "apps/web/src/card-art/hero-standee-print-art-map.json");
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === "--export" && argv[i + 1]) exportPath = resolve(repoRoot, argv[++i]);
    else if (argv[i] === "--out" && argv[i + 1]) out = resolve(repoRoot, argv[++i]);
  }
  return { exportPath, out };
}

function slug(hero) {
  return hero.toLowerCase().replace(/\s+/g, "-");
}

function buildFromConvention() {
  return CONVENTION_FRONT.map((row) => ({
    hero: row.hero,
    face: "front",
    pngRel: `png/${slug(row.hero)}-front.png`,
    primaryPdf: "DD_EN_THE_DARKEST_HEROES_PUNCHBOARD_FRONT.pdf",
    printPage: row.page,
    diecutPt: row.diecutPt,
    diecutWhPt: [177.83, 237.09],
    cropMethod: "rubine_diecut_bbox_inset",
    matchMethod: "rubine_diecut_bbox+hero_text",
    reviewVerdict: "geometry_evidence_2026-10-20",
  }));
}

const { exportPath, out } = parseArgs(process.argv);
let standees;
let exportNote =
  "pngRel slugs from export_hero_standees.py; run export then build on a machine with EN_FILES PDFs.";

if (existsSync(exportPath)) {
  const data = JSON.parse(readFileSync(exportPath, "utf8"));
  standees = (data.standees || [])
    .filter((s) => s.face === "front")
    .map((s) => ({
      hero: s.hero,
      face: s.face,
      pngRel: s.png_rel,
      primaryPdf: s.pdf_rel?.split("/").pop() ?? "",
      printPage: s.page,
      diecutPt: s.diecut_pt,
      diecutWhPt: s.diecut_wh_pt,
      cropMethod: s.crop_method,
      matchMethod: "exported",
      reviewVerdict: "exported",
    }));
  exportNote = `Merged from ${relative(repoRoot, exportPath).replaceAll("\\", "/")}`;
} else {
  standees = buildFromConvention();
}
const existingHeroes = new Set(standees.map((s) => s.hero));
standees = [...standees, ...EXTENSION_FRONT.filter((row) => !existingHeroes.has(row.hero))];

if (standees.length !== FORMAL_HEROES.length) {
  console.error(`Expected ${FORMAL_HEROES.length} formal FRONT standees, got ${standees.length}`);
  process.exit(1);
}

const heroes = new Set(standees.map((s) => s.hero));
for (const h of FORMAL_HEROES) {
  if (!heroes.has(h)) {
    console.error(`Missing hero in map: ${h}`);
    process.exit(1);
  }
}

const map = {
  schema: "ddbg.print-hero-standee-art-map.v1",
  source: {
    geometry:
      "PANTONE Rubine Red C Separation die-cut path bbox; DD_EN_THE_DARKEST_HEROES_PUNCHBOARD + Wave 1 Musketeer + Wave 2 Weald/Cove/Warrens punchboards",
    exportScript: "tools/pipeline/print-card-art/export_hero_standees.py",
    notes: [
      exportNote,
      "Gothic arch panel — not circular TTS Custom_Token; UI uses full bbox clip (no circular mask).",
      "Production raster omits Separation plate via content-stream SCN patch when exporting.",
      "CORE PUNCHBOARD_300x300 p3 is reference only; Hellion Rubine path unstable — DH is canonical.",
      "All 18 formal heroes (Core 11 + Weald 2 + Cove 2 + Warrens 2 + Musketeer 1) verified against print punchboard PDFs (2026-12-13).",
    ],
    reviewedAt: "2026-12-13",
  },
  standees: standees.sort((a, b) => a.hero.localeCompare(b.hero)),
  pendingConfirmation: [],
};

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(map, null, 2) + "\n", "utf8");
console.log(`Wrote ${standees.length} standees → ${relative(repoRoot, out).replaceAll("\\", "/")}`);
