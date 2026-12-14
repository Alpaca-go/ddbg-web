import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadGlyphMap, resolveGlyph } from "../../../src/shared/dictionary/glyph-map";
import { rawFileSchema } from "../../../src/shared/extract/raw";

const readRaw = (rel: string) =>
  rawFileSchema.parse(
    JSON.parse(readFileSync(new URL(`../../../extract/${rel}`, import.meta.url), "utf8")),
  );
const coveMedium = readRaw("extension/cove/raw/monster_medium.json");
const coveLarge = readRaw("extension/cove/raw/monster_large.json");
const rawIcon = (raw: ReturnType<typeof readRaw>, id: string, index: number) =>
  raw.cards.find((card) => card.id === id)!.faces.front.icons[index]!.iconId;
const glyphByRank = (rank: number) =>
  loadGlyphMap().glyphs.find((entry) => entry.rank === rank)!.glyph;

/** Kyries 2026-12-03：Cove 07 夹 t62u 15 枚在表 B 收敛为规范表 A 语义或 tile_start_marker。 */
const NAMED_GLYPHS: Array<{
  label: string;
  iconId: string;
  rank: number;
  target: string;
  artCategory?: string;
}> = [
  {
    label: "E5",
    iconId: glyphByRank(1212),
    rank: 1212,
    target: "art_ignore",
    artCategory: "tile_start_marker",
  },
  {
    label: "E20",
    iconId: glyphByRank(1213),
    rank: 1213,
    target: "art_ignore",
    artCategory: "tile_start_marker",
  },
  {
    label: "E34",
    iconId: glyphByRank(1214),
    rank: 1214,
    target: "art_ignore",
    artCategory: "tile_start_marker",
  },
  { label: "E13", iconId: glyphByRank(1215), rank: 1215, target: "tool_provision" },
  { label: "E14", iconId: glyphByRank(1216), rank: 1216, target: "dodge" },
  { label: "E43", iconId: glyphByRank(1217), rank: 1217, target: "stun" },
  { label: "E46", iconId: glyphByRank(1218), rank: 1218, target: "speed" },
  { label: "F11", iconId: glyphByRank(1219), rank: 1219, target: "speed" },
  { label: "E1", iconId: glyphByRank(1220), rank: 1220, target: "occupancy_pips" },
  { label: "E6", iconId: glyphByRank(1221), rank: 1221, target: "occupancy_pips" },
  { label: "E21", iconId: glyphByRank(1222), rank: 1222, target: "occupancy_pips" },
  { label: "E10", iconId: glyphByRank(1223), rank: 1223, target: "occupancy_pips" },
  { label: "F12", iconId: glyphByRank(1226), rank: 1226, target: "summon" },
  {
    label: "F38",
    iconId: rawIcon(coveMedium, "monster_medium:cove:p010", 14),
    rank: 1227,
    target: "range",
  },
  {
    label: "F32",
    iconId: rawIcon(coveLarge, "monster_large:cove:p001", 36),
    rank: 1228,
    target: "target_effects",
  },
];

describe("Cove t62u（rank 1212–1228）表 B 归类回归", () => {
  it("15 枚在表 B 保留印刷指纹并映射至规范表 A 语义或 tile_start_marker", () => {
    for (const row of NAMED_GLYPHS) {
      const icon = resolveGlyph(row.iconId);
      expect(icon, row.label).toBeDefined();
      expect(icon!.rank, row.label).toBe(row.rank);
      expect(icon!.target, row.label).toBe(row.target);
      if (row.artCategory) {
        expect(icon!.artCategory, row.label).toBe(row.artCategory);
      }
    }
  });

  it("E44 保持 life，F56 使用 wound 而非 life", () => {
    const e44 = resolveGlyph(glyphByRank(1224));
    expect(e44).toMatchObject({ rank: 1224, target: "life", status: "confirmed" });

    const f56 = resolveGlyph(rawIcon(coveMedium, "monster_medium:cove:p004", 32));
    expect(f56).toMatchObject({ rank: 1225, target: "wound", status: "confirmed" });
  });
});
