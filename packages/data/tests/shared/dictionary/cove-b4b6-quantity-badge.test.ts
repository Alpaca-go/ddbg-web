import { readFileSync } from "node:fs";
import additions from "../../../dictionary/print-icon-additions.json";
import semantics from "../../../dictionary/icon-semantics-v1.json";
import { loadGlyphMap } from "../../../src/shared/dictionary/glyph-map";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import {
  distributionSource,
  footerDistributionLines,
} from "../../../src/cove/quests/quest-cards-parse.build";
import { describe, expect, it } from "vitest";

const glyphByRank = (rank: number) =>
  loadGlyphMap().glyphs.find((entry) => entry.rank === rank)!.glyph;
const MERGE_TARGET = glyphByRank(262);
const B4_RANK = 1094;
const B6_RANK = 1095;

function additionByRank(rank: number) {
  const iconId = glyphByRank(rank);
  return additions.find((row) => row.iconId === iconId);
}

describe("Cove B4/B6 灰色数量角标并入 decor@262（Kyries 2026-12-03）", () => {
  it.each([
    [B4_RANK, "B4"],
    [B6_RANK, "B6"],
  ] as const)("%s rank %i 保留指纹、decor key、merged_into 目标", (rank, label) => {
    const iconId = glyphByRank(rank);
    const row = additionByRank(rank);
    expect(row, label).toBeDefined();
    expect(row!.iconId).toBe(iconId);
    expect(row!.rank).toBe(rank);
    expect(row!.status).toBe("decor");
    expect(row!.key).toBe("decor");
    expect(row!.kind).toBe("decor");
    expect(row!.notes).toContain("Kyries 2026-12-03");
    expect(row!.notes).toContain("不是分布 kind");
    expect(row!.notes).toContain(`merged_into=${MERGE_TARGET}`);
  });

  it("icon-semantics decor 别名含 B4/B6，无独立 quantity 类 key", () => {
    const b4 = glyphByRank(B4_RANK);
    const b6 = glyphByRank(B6_RANK);
    const decor = semantics.keys.find((entry) => entry.key === "decor");
    expect(decor?.aliases).toEqual(expect.arrayContaining([b4, b6, MERGE_TARGET]));
    expect(semantics.keys.some((entry) => entry.key === b4 || entry.key === b6)).toBe(false);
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
    const b6 = glyphByRank(B6_RANK);
    const b4 = glyphByRank(B4_RANK);
    const p10Footer = footerDistributionLines(["XP", `{icon:${dark}} 1 {icon:${b6}} 3`]);
    const p13Footer = footerDistributionLines(["XP", `{icon:${dark}} 1 {icon:${b4}} 1`]);
    expect(distributionSource(10, p10Footer)).not.toContain(b6);
    expect(distributionSource(13, p13Footer)).not.toContain(b4);
  });
});
