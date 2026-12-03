import { expect, it } from "vitest";
import { loadNormalizedWealdHigherQuests } from "../../../src/weald/write";

it("Lost Supplies 用箱子替换普通补给骰并保留其它奖励", () => {
  const { cards } = loadNormalizedWealdHigherQuests();
  expect(cards.find((c) => c.source.page === 10)?.approvedOverrides).toEqual([
    {
      kind: "lostSupplies",
      skipNormalEmbarkDice: true,
      chestRolls: 2,
      preserveOtherRewards: true,
      returnedGoldPerProvision: 1,
    },
  ]);
});
