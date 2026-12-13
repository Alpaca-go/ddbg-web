import { describe, expect, it } from "vitest";
import overridesFile from "../../../dictionary/glyph-overrides.json";
import {
  glyphMapSchema,
  loadGlyphMap,
  resolveGlyph,
  resolveGlyphEffect,
} from "../../../src/shared/dictionary/glyph-map";
import {
  canonicalSemanticKey,
  isArtIgnoreKey,
  loadIconEffectsCatalog,
} from "../../../src/shared/dictionary/icon-effects";
import { loadIconDictionary } from "../../../src/shared/dictionary/load";

const ROOM_TYPE_BY_MEANING_EN: Readonly<Record<string, string>> = {
  "Empty Room": "room_empty",
  "Dark Room": "room_dark",
  "Curio Room": "room_curio",
  "Trap Room": "room_trap",
  "Treasure Room": "room_treasure",
  "Lair Room": "room_lair",
  "Objective Room": "room_objective",
};

describe("glyph-map 构建期印刷哈希归类表（表 B）", () => {
  const glyphMap = loadGlyphMap();
  const legacy = loadIconDictionary();
  const effects = loadIconEffectsCatalog();
  const overridesByGlyph = new Map(overridesFile.overrides.map((entry) => [entry.glyph, entry]));

  it("无损覆盖 v1.8 + additions 全部 1,248 条哈希并准确应用 Stage 3 拍板与收敛规则", () => {
    expect(glyphMap.glyphCount).toBe(legacy.icons.length);
    expect(glyphMap.glyphs).toHaveLength(1248);

    const effectKeys = new Set(effects.entries.map((entry) => entry.key));
    for (const icon of legacy.icons) {
      const mapped = resolveGlyph(icon.iconId);
      expect(mapped, icon.iconId).toBeDefined();
      expect(mapped!.rank).toBe(icon.rank);

      const override = overridesByGlyph.get(icon.iconId);
      if (override) {
        expect(mapped!.target).toBe(override.target);
        expect(mapped!.status).toBe(override.status);
        expect(mapped!.source).toBe(override.source);
        if (override.target === "art_ignore") {
          expect(mapped!.artCategory).toBe(override.artCategory);
        }
        continue;
      }

      if (icon.key === "bleed_blight") {
        expect(mapped!.target).toBeNull();
        expect(mapped!.status).toBe("needs_review");
        continue;
      }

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
      } else if (icon.key === "room_type") {
        expect(mapped!.target).toBe(ROOM_TYPE_BY_MEANING_EN[icon.meaning_en]);
      } else {
        const expected = canonicalSemanticKey(icon.key);
        expect(mapped!.target).toBe(expected);
        expect(effectKeys.has(mapped!.target!)).toBe(true);
      }
    }

    const unsettled = glyphMap.glyphs.filter((g) => g.target === null);
    expect(unsettled).toHaveLength(53);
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

    const resistEntry = legacy.icons.find((icon) => icon.key === "bleed_resist")!;
    const resolvedResist = resolveGlyphEffect(resistEntry.iconId);
    expect(resolvedResist.kind).toBe("semantic");
    if (resolvedResist.kind === "semantic") {
      expect(resolvedResist.effect.key).toBe("bleed");
    }

    const pilferLoot = legacy.icons.find((icon) => icon.rank === 529)!;
    const resolvedLoot = resolveGlyphEffect(pilferLoot.iconId);
    expect(resolvedLoot.kind).toBe("semantic");
    if (resolvedLoot.kind === "semantic") {
      expect(resolvedLoot.effect.key).toBe("loot_token");
    }

    const artEntry = legacy.icons.find((icon) => icon.key === "banner_ornament")!;
    const resolvedArt = resolveGlyphEffect(artEntry.iconId);
    expect(resolvedArt.kind).toBe("art_ignore");
    if (resolvedArt.kind === "art_ignore") {
      expect(resolvedArt.artCategory).toBe("banner_ornament");
    }

    const unreviewedEntry = glyphMap.glyphs.find((g) => g.target === null)!;
    expect(resolveGlyphEffect(unreviewedEntry.glyph).kind).toBe("unverified");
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
