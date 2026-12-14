import { describe, expect, it } from "vitest";
import { approvedResolveLookup } from "../../../src/core/hamlet/approved-resolve-icons.build";
import { loadGlyphMap } from "../../../src/shared/dictionary/glyph-map";
import { createGlyphLookup } from "../../../src/shared/icons";

const glyphByRank = (rank: number) =>
  loadGlyphMap().glyphs.find((entry) => entry.rank === rank)!.glyph;

describe("卡面限定批准", () => {
  it("批准不扩散奇癖 / 其他卡，箭头归类为 art_ignore", () => {
    const base = createGlyphLookup();
    for (const id of [glyphByRank(668), glyphByRank(731)]) {
      expect(approvedResolveLookup("virtue_affliction:p008", base).resolve(id)).toMatchObject({
        key: "wound",
        naming: "confirmed",
        artIgnore: false,
      });
      expect(approvedResolveLookup("quirk:p032", base).resolve(id)).toEqual(base.resolve(id));
      expect(base.resolve(id)).toMatchObject({
        naming: "confirmed",
        key: "wound",
        artIgnore: false,
      });
    }
    const arrow = glyphByRank(687);
    expect(approvedResolveLookup("virtue_affliction:p010", base).resolve(arrow)).toMatchObject({
      key: "d10_result_guide_arrow",
      artIgnore: true,
    });
    expect(approvedResolveLookup("virtue_affliction:p008", base).resolve(arrow)).toEqual(
      base.resolve(arrow),
    );
  });
});
