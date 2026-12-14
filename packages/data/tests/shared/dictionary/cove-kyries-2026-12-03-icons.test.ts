import { readFileSync } from "node:fs";
import { loadGlyphMap, resolveGlyph } from "../../../src/shared/dictionary/glyph-map";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import { describe, expect, it } from "vitest";

const readRaw = (rel: string) =>
  rawFileSchema.parse(
    JSON.parse(readFileSync(new URL(`../../../extract/${rel}`, import.meta.url), "utf8")),
  );
const coveMedium = readRaw("extension/cove/raw/monster_medium.json");
const coveLarge = readRaw("extension/cove/raw/monster_large.json");
const coreTiles = readRaw("corebox/raw/dungeon_tile.json");
const rawIcon = (raw: ReturnType<typeof readRaw>, id: string, index: number) =>
  raw.cards.find((card) => card.id === id)!.faces.front.icons[index]!.iconId;
const glyphByRank = (rank: number) =>
  loadGlyphMap().glyphs.find((entry) => entry.rank === rank)!.glyph;

/** 整合分支错开 #883（1232）/#887（1233）后为 1234–1246 */
const BATCH = [
  {
    label: "F6",
    iconId: glyphByRank(1234),
    target: "life",
    rank: 1234,
    value: 60,
    valueInGlyph: true,
  },
  {
    label: "F26",
    iconId: glyphByRank(1235),
    target: "life",
    rank: 1235,
    value: 30,
    valueInGlyph: true,
  },
  {
    label: "F27",
    iconId: glyphByRank(1236),
    target: "art_ignore",
    artCategory: "skill_number",
    rank: 1236,
  },
  {
    label: "F13",
    iconId: rawIcon(coveMedium, "monster_medium:cove:p013", 24),
    target: "debuff",
    rank: 1237,
  },
  {
    label: "F50",
    iconId: rawIcon(coveMedium, "monster_medium:cove:p010", 19),
    target: "debuff",
    rank: 1238,
  },
  {
    label: "F112",
    iconId: rawIcon(coveLarge, "monster_large:cove:p001", 34),
    target: "debuff",
    rank: 1239,
  },
  {
    label: "F63",
    iconId: rawIcon(coveMedium, "monster_medium:cove:p016", 10),
    target: "bleed",
    rank: 1240,
  },
  {
    label: "F72",
    iconId: glyphByRank(1241),
    target: "damage",
    rank: 1241,
    value: 2,
    valueInGlyph: true,
  },
  {
    label: "F80",
    iconId: rawIcon(coveMedium, "monster_medium:cove:p010", 20),
    target: "disease",
    rank: 1242,
  },
  {
    label: "I25",
    iconId: rawIcon(coreTiles, "dungeon_tile:p001", 19),
    target: "loot_token",
    rank: 1243,
  },
  { label: "E31", iconId: glyphByRank(1244), target: "monster_support", rank: 1244 },
  { label: "F90", iconId: glyphByRank(1245), target: "negative_quirk", rank: 1245 },
  { label: "I40", iconId: glyphByRank(1246), target: "high_ground", rank: 1246 },
] as const;

const UNTOUCHED = [
  glyphByRank(1230),
  glyphByRank(1229),
  rawIcon(coveLarge, "monster_large:cove:p001", 9),
];

describe("Cove Kyries 2026-12-03：13 枚点名图标（表 B 回归）", () => {
  it("rank 1234–1246 全部在表 B 正确归类至表 A 或 art_ignore", () => {
    for (const row of BATCH) {
      const entry = resolveGlyph(row.iconId);
      expect(entry, row.label).toBeDefined();
      expect(entry!.rank).toBe(row.rank);
      expect(entry!.target).toBe(row.target);
      expect(entry!.source).toBe("kyries_approved_proposal_2026-12-03");
      if ("artCategory" in row) {
        expect(entry!.artCategory).toBe(row.artCategory);
      }
      if ("valueInGlyph" in row && row.valueInGlyph) {
        expect(entry!.valueInGlyph).toBe(true);
        expect(entry!.value).toBe(row.value);
      }
    }
    for (const iconId of UNTOUCHED) {
      const entry = resolveGlyph(iconId);
      expect(entry).toBeDefined();
      expect(entry!.rank).toBeLessThan(1232);
    }
  });
});
