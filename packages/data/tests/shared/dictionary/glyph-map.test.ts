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
import { loadIconDictionary } from "../../../src/shared/dictionary/load";

describe("glyph-map 构建期印刷哈希归类表（表 B）", () => {
  const glyphMap = loadGlyphMap();
  const legacy = loadIconDictionary();
  const effects = loadIconEffectsCatalog();

  it("无损覆盖 v1.8 + print-icon-additions 全部 1,248 条印刷哈希", () => {
    expect(glyphMap.glyphCount).toBe(legacy.icons.length);
    expect(glyphMap.glyphs).toHaveLength(1248);

    const effectKeys = new Set(effects.entries.map((entry) => entry.key));
    for (const icon of legacy.icons) {
      const mapped = resolveGlyph(icon.iconId);
      expect(mapped, icon.iconId).toBeDefined();
      expect(mapped!.rank).toBe(icon.rank);
      expect(mapped!.status).toBe(icon.status);
      if (
        icon.status === "unreviewed" ||
        icon.status === "unsure" ||
        icon.status === "needs_review"
      ) {
        expect(mapped!.target).toBeNull();
      } else if (icon.status === "decor" || isArtIgnoreKey(icon.key)) {
        expect(mapped!.target).toBe("art_ignore");
        expect(mapped!.artCategory).toBe(icon.status === "decor" ? "decor" : icon.key);
      } else {
        expect(mapped!.target).toBe(icon.key);
        expect(effectKeys.has(mapped!.target!)).toBe(true);
      }
    }
  });

  it("resolveGlyphEffect 可一步将哈希解析为表 A 效果条目、美术忽略或未核实状态", () => {
    const bleedEntry = legacy.icons.find((icon) => icon.key === "bleed")!;
    const resolvedBleed = resolveGlyphEffect(bleedEntry.iconId);
    expect(resolvedBleed.kind).toBe("semantic");
    if (resolvedBleed.kind === "semantic") {
      expect(resolvedBleed.effect.key).toBe("bleed");
      expect(resolvedBleed.effect.role).toBe("effect");
      expect(resolvedBleed.effect.effect?.primitive).toBe("apply_status");
    }

    const artEntry = legacy.icons.find((icon) => icon.key === "banner_ornament")!;
    const resolvedArt = resolveGlyphEffect(artEntry.iconId);
    expect(resolvedArt.kind).toBe("art_ignore");
    if (resolvedArt.kind === "art_ignore") {
      expect(resolvedArt.artCategory).toBe("banner_ornament");
    }

    const unreviewedEntry = legacy.icons.find((icon) => icon.status === "unreviewed")!;
    expect(resolveGlyphEffect(unreviewedEntry.iconId).kind).toBe("unverified");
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
