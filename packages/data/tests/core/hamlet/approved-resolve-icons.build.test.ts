import { describe, expect, it } from "vitest";
import { approvedResolveLookup } from "../../../src/core/hamlet/approved-resolve-icons.build";
import { loadGlyphMap } from "../../../src/shared/dictionary/glyph-map";
import { createIconLookup } from "../../../src/shared/icons";
import { iconDictionarySchema } from "../../../src/shared/dictionary/schema";
import { readFileSync } from "node:fs";

const glyphByRank = (rank: number) =>
  loadGlyphMap().glyphs.find((entry) => entry.rank === rank)!.glyph;

const dictionary = iconDictionarySchema.parse(
  JSON.parse(
    readFileSync(new URL("../../../dictionary/icon-dictionary-v1.8.json", import.meta.url), "utf8"),
  ),
);
describe("卡面限定批准", () => {
  it("批准不扩散奇癖 / 其他卡，箭头不是角色标记，数值保持 null", () => {
    const base = createIconLookup(dictionary);
    for (const id of [glyphByRank(668), glyphByRank(731)]) {
      expect(approvedResolveLookup("virtue_affliction:p008", base).resolve(id)).toMatchObject({
        key: "wound",
        naming: "confirmed",
        value: null,
      });
      expect(approvedResolveLookup("quirk:p032", base).resolve(id)).toEqual(base.resolve(id));
      expect(base.resolve(id)).toMatchObject({
        naming: "confirmed",
        key: "wound",
        meaning_zh: "创伤",
      });
    }
    const arrow = glyphByRank(687);
    expect(approvedResolveLookup("virtue_affliction:p010", base).resolve(arrow)).toMatchObject({
      key: "result_table_arrow",
      kind: "marker",
    });
    expect(approvedResolveLookup("virtue_affliction:p008", base).resolve(arrow)).toEqual(
      base.resolve(arrow),
    );
  });
});
