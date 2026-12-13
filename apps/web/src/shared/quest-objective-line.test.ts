import { questDistributionById } from "../../../../packages/data/src/shared/quests/basic-quests";
import { describe, expect, it } from "vitest";
import { createDungeonSandbox } from "@ddbg/engine";
import { questMapP001 as layout } from "../../../../packages/data/tests/helpers/quest-map-p001";
import { questObjectiveProgressLine, questXpProgressShort } from "./quest-objective-line";
const distribution = questDistributionById("quest:p001");

describe("questObjectiveProgressLine", () => {
  it("reads cleared rooms for scout quest", () => {
    const initial = createDungeonSandbox(1, layout, distribution, "standard", "S");
    const line = questObjectiveProgressLine(initial);
    expect(line).toContain("Scout Ahead I");
    expect(line).toContain("任务 XP 0/");
    expect(questXpProgressShort(initial)).toMatch(/^任务 XP \d+\/\d+$/);
  });
});
