import { readFileSync } from "node:fs";
import { loadGlyphMap, resolveGlyphEffect } from "../../../src/shared/dictionary/glyph-map";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import {
  distributionSource,
  footerDistributionLines,
} from "../../../src/cove/quests/quest-cards-parse.build";
import { describe, expect, it } from "vitest";

const glyphEntryByRank = (rank: number) =>
  loadGlyphMap().glyphs.find((entry) => entry.rank === rank)!;
const B4_RANK = 1094;
const B6_RANK = 1095;

describe("Cove B4/B6 灰色数量角标在表 B 归类为 art_ignore/decor", () => {
  it.each([
    [B4_RANK, "B4"],
    [B6_RANK, "B6"],
  ] as const)("%s rank %i 在表 B 为 decor 忽略项，不参与房间分布 kind", (rank, label) => {
    const entry = glyphEntryByRank(rank);
    expect(entry, label).toMatchObject({
      rank,
      target: "art_ignore",
      artCategory: "decor",
      status: "decor",
    });
    expect(resolveGlyphEffect(entry.glyph)).toMatchObject({
      kind: "art_ignore",
      artCategory: "decor",
    });
  });

  it("任务底栏来源说明不把 B4/B6 记入待确认 hash", () => {
    const wealdQuestRaw = rawFileSchema.parse(
      JSON.parse(
        readFileSync(
          new URL("../../../extract/extension/weald/raw/quest.json", import.meta.url),
          "utf8",
        ),
      ),
    );
    const dark = wealdQuestRaw.cards.find((c) => c.id === "quest:weald:p001")!.faces.front.icons[7]!
      .iconId;
    const b6 = glyphEntryByRank(B6_RANK).glyph;
    const b4 = glyphEntryByRank(B4_RANK).glyph;
    const p10Footer = footerDistributionLines(["XP", `{icon:${dark}} 1 {icon:${b6}} 3`]);
    const p13Footer = footerDistributionLines(["XP", `{icon:${dark}} 1 {icon:${b4}} 1`]);
    expect(distributionSource(10, p10Footer)).not.toContain(b6);
    expect(distributionSource(13, p13Footer)).not.toContain(b4);
  });
});
