import { expect, it } from "vitest";
import { loadNormalizedWealdHigherQuests } from "../../../src/weald/write";

it("The Infected 分别保留两份腐蚀数值、时长及印刷措辞", () => {
  const { cards } = loadNormalizedWealdHigherQuests();
  expect(cards.find((c) => c.source.page === 14)?.approvedOverrides).toEqual([
    { kind: "lairDeathBlight", amount: 2, stacks: 2, duration: 2 },
  ]);
  expect(cards.find((c) => c.source.page === 14)?.specialRuleLines.join(" ")).toContain("2t");
});
