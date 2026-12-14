import { describe, expect, it } from "vitest";
import {
  glyphMapSchema,
  loadGlyphMap,
  resolveGlyph,
  resolveGlyphEffect,
} from "../../../src/shared/dictionary/glyph-map";
import {
  isArtIgnoreKey,
  loadIconEffectsCatalog,
} from "../../../src/shared/dictionary/icon-effects";

describe("glyph-map 构建期印刷哈希归类表（表 B 独立真源）", () => {
  const glyphMap = loadGlyphMap();
  const effects = loadIconEffectsCatalog();

  it("表 B 全部 1,324 条哈希均已结案、rank 连续且与表 A 严格闭环", () => {
    expect(glyphMap.glyphCount).toBe(glyphMap.glyphs.length);
    expect(glyphMap.glyphs).toHaveLength(1324);

    const effectKeys = new Set(effects.entries.map((entry) => entry.key));
    const seen = new Set<string>();
    for (const [index, entry] of glyphMap.glyphs.entries()) {
      expect(seen.has(entry.glyph), entry.glyph).toBe(false);
      seen.add(entry.glyph);
      expect(entry.rank).toBe(index + 1);
      expect(entry.target).not.toBeNull();
      expect(["confirmed", "confirmed_rulebook", "decor"]).toContain(entry.status);
      if (entry.target === "art_ignore") {
        expect(entry.artCategory).toBeDefined();
        expect(isArtIgnoreKey(entry.artCategory!), entry.glyph).toBe(true);
      } else {
        expect(effectKeys.has(entry.target!), entry.glyph).toBe(true);
        expect(entry.artCategory).toBeUndefined();
      }
      expect(resolveGlyph(entry.glyph)).toEqual(entry);
    }

    const unsettled = glyphMap.glyphs.filter((g) => g.target === null);
    expect(unsettled).toHaveLength(0);
  });

  it("resolveGlyphEffect 可一步将哈希解析为表 A 效果条目、美术忽略或未核实状态", () => {
    const bleedEntry = glyphMap.glyphs.find((icon) => icon.target === "bleed")!;
    const resolvedBleed = resolveGlyphEffect(bleedEntry.glyph);
    expect(resolvedBleed.kind).toBe("semantic");
    if (resolvedBleed.kind === "semantic") {
      expect(resolvedBleed.effect.key).toBe("bleed");
      expect(resolvedBleed.effect.role).toBe("effect");
      expect(resolvedBleed.effect.effect?.primitive).toBe("apply_status");
    }

    const pilferLoot = glyphMap.glyphs.find((icon) => icon.rank === 529)!;
    const resolvedLoot = resolveGlyphEffect(pilferLoot.glyph);
    expect(resolvedLoot.kind).toBe("semantic");
    if (resolvedLoot.kind === "semantic") {
      expect(resolvedLoot.effect.key).toBe("loot_token");
    }

    const artEntry = glyphMap.glyphs.find((icon) => icon.artCategory === "banner_ornament")!;
    const resolvedArt = resolveGlyphEffect(artEntry.glyph);
    expect(resolvedArt.kind).toBe("art_ignore");
    if (resolvedArt.kind === "art_ignore") {
      expect(resolvedArt.artCategory).toBe("banner_ornament");
    }

    expect(resolveGlyphEffect("not-a-registered-glyph")).toEqual({
      kind: "unverified",
      glyph: null,
    });
  });

  it("拒绝未在表 A 登记的目标语义或非法 artCategory", () => {
    expect(() =>
      glyphMapSchema.parse({
        schema: "ddbg-glyph-map-v1",
        glyphCount: 1,
        glyphs: [
          {
            glyph: "a".repeat(10),
            rank: 1,
            target: "unregistered_semantic_key",
            status: "confirmed",
          },
        ],
      }),
    ).toThrow("target 未在表 A icon-effects.json 登记");
  });
});
