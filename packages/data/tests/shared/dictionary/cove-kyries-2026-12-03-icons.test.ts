import { readFileSync } from "node:fs";
import additions from "../../../dictionary/print-icon-additions.json";
import { loadGlyphMap } from "../../../src/shared/dictionary/glyph-map";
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
    key: "life",
    rank: 1234,
    value: 60,
    valueInGlyph: true,
  },
  {
    label: "F26",
    iconId: glyphByRank(1235),
    key: "life",
    rank: 1235,
    value: 30,
    valueInGlyph: true,
  },
  { label: "F27", iconId: glyphByRank(1236), key: "skill_number", rank: 1236 },
  {
    label: "F13",
    iconId: rawIcon(coveMedium, "monster_medium:cove:p013", 24),
    key: "debuff",
    rank: 1237,
  },
  {
    label: "F50",
    iconId: rawIcon(coveMedium, "monster_medium:cove:p010", 19),
    key: "debuff",
    rank: 1238,
  },
  {
    label: "F112",
    iconId: rawIcon(coveLarge, "monster_large:cove:p001", 34),
    key: "debuff",
    rank: 1239,
  },
  {
    label: "F63",
    iconId: rawIcon(coveMedium, "monster_medium:cove:p016", 10),
    key: "bleed",
    rank: 1240,
  },
  {
    label: "F72",
    iconId: glyphByRank(1241),
    key: "damage",
    rank: 1241,
    value: 2,
    valueInGlyph: true,
  },
  {
    label: "F80",
    iconId: rawIcon(coveMedium, "monster_medium:cove:p010", 20),
    key: "disease",
    rank: 1242,
  },
  {
    label: "I25",
    iconId: rawIcon(coreTiles, "dungeon_tile:p001", 19),
    key: "loot_token_placement",
    rank: 1243,
  },
  { label: "E31", iconId: glyphByRank(1244), key: "monster_support", rank: 1244 },
  { label: "F90", iconId: glyphByRank(1245), key: "negative_quirk", rank: 1245 },
  { label: "I40", iconId: glyphByRank(1246), key: "high_ground", rank: 1246 },
] as const;

const UNTOUCHED = new Set([
  glyphByRank(1230),
  glyphByRank(1229),
  rawIcon(coveLarge, "monster_large:cove:p001", 9),
]);

describe("Cove Kyries 2026-12-03：13 枚点名图标", () => {
  const byId = new Map(additions.map((row) => [row.iconId, row]));

  it("rank 1234–1246 全部在 additions，key 与 merged_into 口径", () => {
    for (const row of BATCH) {
      const entry = byId.get(row.iconId);
      expect(entry, row.label).toBeDefined();
      expect(entry!.rank).toBe(row.rank);
      expect(entry!.key).toBe(row.key);
      expect(entry!.source).toBe("kyries_approved_proposal_2026-12-03");
      expect(entry!.notes.includes("merged_into=")).toBe(false);
      if ("valueInGlyph" in row && row.valueInGlyph) {
        expect(entry!.value_in_glyph).toBe(true);
        expect(entry!.value).toBe(row.value);
      }
    }
    for (const iconId of UNTOUCHED) {
      const before = additions.filter((r) => r.rank < 1232 && r.iconId === iconId);
      expect(before.length).toBe(1);
    }
  });

  it("新语义 notes 显式禁止错误旧 key", () => {
    const e31 = byId.get(glyphByRank(1244))!.notes;
    for (const fragment of ["start_monster_support", "start_hero_support", "stance_support_lit"]) {
      expect(e31.includes(fragment)).toBe(true);
    }
    const f90 = byId.get(glyphByRank(1245))!.notes;
    expect(f90.includes("draw_negative_quirk")).toBe(true);
    const i40 = byId.get(glyphByRank(1246))!.notes;
    for (const fragment of [glyphByRank(1080), "occupancy_pips_with_high_ground"]) {
      expect(i40.includes(fragment)).toBe(true);
    }
  });
});
