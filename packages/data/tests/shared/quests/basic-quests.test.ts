import { expect, it } from "vitest";
import { basicQuests, questPrintedXpCap } from "../../../src/shared/quests/basic-quests";
import { coveTestTheWatersQuestSummarySchema } from "../../../src/shared/quest-summary";

it("任务经验上限为整数，水样上限独立于目标房数量", () => {
  for (const quest of basicQuests) {
    const cap = questPrintedXpCap(quest, { broughtBackCount: 3 });
    expect(Number.isInteger(cap), quest.id).toBe(true);
  }
  const water = basicQuests.find((q) => q.id === "quest:cove:p001")!;
  expect(questPrintedXpCap(water)).toBe(3);
  const summary = {
    questId: water.id,
    name: water.name,
    clearedRoomIds: [],
    sampleWoundCount: 6,
    xpPerHero: 3,
    stagecoachXp: 3,
    awarded: false,
  };
  expect(coveTestTheWatersQuestSummarySchema.safeParse(summary).success).toBe(true);
  for (const invalid of [{ sampleWoundCount: 7 }, { sampleWoundCount: 5 }, { xpPerHero: 1.5 }])
    expect(coveTestTheWatersQuestSummarySchema.safeParse({ ...summary, ...invalid }).success).toBe(
      false,
    );
});
