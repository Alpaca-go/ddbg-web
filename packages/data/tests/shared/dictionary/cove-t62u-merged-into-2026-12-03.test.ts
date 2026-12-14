import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadGlyphMap } from "../../../src/shared/dictionary/glyph-map";
import { iconEntrySchema } from "../../../src/shared/dictionary/schema";
import { rawFileSchema } from "../../../src/shared/extract/raw";

const additionsPath = path.join(
  import.meta.dirname,
  "../../../dictionary/print-icon-additions.json",
);
const additions = iconEntrySchema.array().parse(JSON.parse(readFileSync(additionsPath, "utf8")));
const byIconId = new Map(additions.map((row) => [row.iconId, row]));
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

/** Kyries 2026-12-03：Cove 07 夹 t62u 15 枚 named merged_into（保留 iconId / rank / key）。 */
const NAMED_MERGED_INTO: Array<{
  label: string;
  iconId: string;
  rank: number;
  key: string;
  mergedInto: string;
}> = [
  {
    label: "E5",
    iconId: glyphByRank(1212),
    rank: 1212,
    key: "start_hero_defensive",
    mergedInto: glyphByRank(220),
  },
  {
    label: "E20",
    iconId: glyphByRank(1213),
    rank: 1213,
    key: "start_hero_defensive",
    mergedInto: glyphByRank(220),
  },
  {
    label: "E34",
    iconId: glyphByRank(1214),
    rank: 1214,
    key: "start_hero_defensive",
    mergedInto: glyphByRank(220),
  },
  {
    label: "E13",
    iconId: glyphByRank(1215),
    rank: 1215,
    key: "tool_provision",
    mergedInto: glyphByRank(222),
  },
  {
    label: "E14",
    iconId: glyphByRank(1216),
    rank: 1216,
    key: "dodge",
    mergedInto: glyphByRank(912),
  },
  {
    label: "E43",
    iconId: glyphByRank(1217),
    rank: 1217,
    key: "stun",
    mergedInto: glyphByRank(15),
  },
  {
    label: "E46",
    iconId: glyphByRank(1218),
    rank: 1218,
    key: "speed",
    mergedInto: glyphByRank(4),
  },
  {
    label: "F11",
    iconId: glyphByRank(1219),
    rank: 1219,
    key: "speed",
    mergedInto: glyphByRank(4),
  },
  {
    label: "E1",
    iconId: glyphByRank(1220),
    rank: 1220,
    key: "occupancy_pips",
    mergedInto: glyphByRank(124),
  },
  {
    label: "E6",
    iconId: glyphByRank(1221),
    rank: 1221,
    key: "occupancy_pips",
    mergedInto: glyphByRank(1028),
  },
  {
    label: "E21",
    iconId: glyphByRank(1222),
    rank: 1222,
    key: "occupancy_pips",
    mergedInto: glyphByRank(1024),
  },
  {
    label: "E10",
    iconId: glyphByRank(1223),
    rank: 1223,
    key: "occupancy_pips",
    mergedInto: glyphByRank(155),
  },
  {
    label: "F12",
    iconId: glyphByRank(1226),
    rank: 1226,
    key: "summon",
    mergedInto: glyphByRank(209),
  },
  {
    label: "F38",
    iconId: rawIcon(coveMedium, "monster_medium:cove:p010", 14),
    rank: 1227,
    key: "range",
    mergedInto: glyphByRank(2),
  },
  {
    label: "F32",
    iconId: rawIcon(coveLarge, "monster_large:cove:p001", 36),
    rank: 1228,
    key: "target_effects",
    mergedInto: glyphByRank(11),
  },
];

describe("Cove t62u（rank 1212–1228）Kyries 2026-12-03 merged_into", () => {
  it("15 枚保留 iconId 与 key，notes 写明 named merged_into", () => {
    for (const row of NAMED_MERGED_INTO) {
      const icon = byIconId.get(row.iconId);
      expect(icon, row.label).toBeDefined();
      if (!icon) continue;
      expect(icon.rank, row.label).toBe(row.rank);
      expect(icon.iconId, row.label).toBe(row.iconId);
      expect(icon.key, row.label).toBe(row.key);
      expect(icon.notes, row.label).toContain("Kyries 2026-12-03 点名 named");
      expect(icon.notes, row.label).toContain(`merged_into=${row.mergedInto}`);
      expect(icon.notes, row.label).toContain("保留印刷指纹");
    }
  });

  it("E44 保持 life 新 hash，不写 merged_into", () => {
    const icon = byIconId.get(glyphByRank(1224));
    expect(icon?.rank).toBe(1224);
    expect(icon?.key).toBe("life");
    expect(icon?.group).toBe("life");
    expect(icon?.notes).toContain("新 hash");
    expect(icon?.notes).not.toContain("merged_into=");
  });

  it("F56 使用 wound，并记录同义目标", () => {
    const icon = byIconId.get(rawIcon(coveMedium, "monster_medium:cove:p004", 32));
    expect(icon?.rank).toBe(1225);
    expect(icon?.key).toBe("wound");
    expect(icon?.kind).toBe("damage_type");
    expect(icon?.group).toBe("wound");
    expect(icon?.key).not.toBe("life");
    expect(icon?.notes).toContain(`merged_into=${glyphByRank(176)}`);
    expect(icon?.meaning_en).toBe("Wound");
  });
});
