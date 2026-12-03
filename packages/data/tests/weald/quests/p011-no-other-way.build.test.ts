import { expect, it } from "vitest";
import { loadNormalizedWealdHigherQuests } from "../../../src/weald/write";

it("No Other Way 保留橡树点燃和撤退核准条件", () => {
  const { cards } = loadNormalizedWealdHigherQuests();
  expect(cards.find((c) => c.source.page === 11)?.approvedOverrides).toEqual([
    {
      kind: "burnOakTiming",
      waitThroughEmptyBattle: true,
      refillAtIgnitionRoundEnd: true,
      burnAfterRounds: 1,
      burningDoesNotEndBattle: true,
      retainObjectiveOnForcedRetreat: true,
    },
  ]);
});
