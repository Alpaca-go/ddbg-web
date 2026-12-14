import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadGlyphMap, resolveGlyph } from "../../../src/shared/dictionary/glyph-map";
import { hasIconEffect } from "../../../src/shared/dictionary/icon-effects";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import { createGlyphLookup } from "../../../src/shared/icons";

const coveCurioRaw = rawFileSchema.parse(
  JSON.parse(
    readFileSync(
      new URL("../../../extract/extension/cove/raw/curio.json", import.meta.url),
      "utf8",
    ),
  ),
);
const curioIcon = (id: string, index: number) =>
  coveCurioRaw.cards.find((card) => card.id === id)!.faces.front.icons[index]!.iconId;
const glyphByRank = (rank: number) =>
  loadGlyphMap().glyphs.find((entry) => entry.rank === rank)!.glyph;

/** Kyries 2026-12-02：Cove 奇物 14 枚印刷哈希在表 B 指向各自表 A 规范语义。 */
const COVE_CURIO_14: readonly (readonly [iconId: string, key: string])[] = [
  [curioIcon("curio:cove:p001", 3), "bleed"],
  [curioIcon("curio:cove:p004", 5), "bleed"],
  [curioIcon("curio:cove:p002", 3), "blight"],
  [curioIcon("curio:cove:p001", 4), "debuff"],
  [curioIcon("curio:cove:p010", 6), "debuff"],
  [curioIcon("curio:cove:p001", 6), "gold"],
  [curioIcon("curio:cove:p002", 5), "gold"],
  [curioIcon("curio:cove:p002", 2), "negative_quirk"],
  [curioIcon("curio:cove:p003", 3), "negative_quirk"],
  [curioIcon("curio:cove:p004", 3), "negative_quirk"],
  [curioIcon("curio:cove:p005", 5), "positive_quirk"],
  [curioIcon("curio:cove:p013", 5), "positive_quirk"],
  [curioIcon("curio:cove:p004", 4), "disease"],
  [curioIcon("curio:cove:p006", 6), "draw_trinket"],
];

const lookup = createGlyphLookup();

describe("Cove 奇物 14 枚 hash 词典（表 B 归类回归）", () => {
  it("14 枚各自保留印刷指纹并映射至表 A 规范语义", () => {
    for (const [iconId, key] of COVE_CURIO_14) {
      const row = resolveGlyph(iconId);
      expect(row, iconId).toBeDefined();
      expect(row!.target).toBe(key);
      expect(row!.status).toBe("confirmed");
      expect(lookup.resolve(iconId)).toMatchObject({ key, naming: "confirmed", artIgnore: false });
    }
    expect(new Set(COVE_CURIO_14.map(([id]) => id)).size).toBe(14);
  });

  it("已核准的疾病图标走 disease，不新建 draw_disease；金币条目不把面值写进 valueInGlyph", () => {
    const disease = resolveGlyph(curioIcon("curio:cove:p004", 4))!;
    expect(disease.target).toBe("disease");
    expect(hasIconEffect("draw_disease")).toBe(false);
    for (const id of [curioIcon("curio:cove:p001", 6), curioIcon("curio:cove:p002", 5)] as const) {
      const entry = resolveGlyph(id)!;
      expect(entry.target).toBe("gold");
      expect(entry.valueInGlyph).toBeUndefined();
    }
  });

  it("rank 984–997 与表 B 可解析，哈希不等于同语义核心盒主指纹", () => {
    const ranks = COVE_CURIO_14.map(([iconId]) => resolveGlyph(iconId)!.rank).sort((a, b) => a - b);
    expect(ranks).toEqual(Array.from({ length: 14 }, (_, i) => 984 + i));
    expect(glyphByRank(986)).toBe(curioIcon("curio:cove:p001", 3));
    expect(glyphByRank(989)).toBe(curioIcon("curio:cove:p004", 4));
    expect(glyphByRank(106)).not.toBe(curioIcon("curio:cove:p001", 3));
  });
});
