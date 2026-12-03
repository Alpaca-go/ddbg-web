import { expect, it } from "vitest";
import { loadNormalizedWealdHigherQuests } from "../../../src/weald/write";

it("p008 固定巢穴3＋随机5，不沿用核心问号分布或误作陷阱3", () => {
  expect(
    loadNormalizedWealdHigherQuests().cards.find((c) => c.source.page === 8)?.distribution,
  ).toEqual({ counts: [{ kind: "lair", count: 3 }], randomSlots: 5 });
});
