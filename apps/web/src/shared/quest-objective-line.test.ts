import {
  CURRENT_WARRENS_LEVEL_TWO_QUESTS,
  questDistributionById,
} from "../../../../packages/data/src/shared/quests/basic-quests";
import { describe, expect, it } from "vitest";
import { createDungeonSandbox } from "@ddbg/engine";
import { questMapP001 as layout } from "../../../../packages/data/tests/helpers/quest-map-p001";
import { questObjectiveProgressLine, questXpProgressShort } from "./quest-objective-line";
const distribution = questDistributionById("quest:p001");

describe("questObjectiveProgressLine", () => {
  it.each(["quest:cove:p003", "quest:cove:p008"] as const)(
    "%s 记录所有 Uca Major，撤退未清房也能预览，经验封顶",
    (id) => {
      const initial = createDungeonSandbox(1, layout, distribution);
      const dungeon = {
        ...initial.dungeon!,
        questDistribution: questDistributionById(id),
        coveUcaMajorKills: 4,
      };
      expect(questObjectiveProgressLine({ ...initial, dungeon })).toContain(
        "任务 XP 3/3 · 已击杀 Uca Major 4",
      );
    },
  );
  it("海湾按水样进度预览经验，不按清房数推算", () => {
    const initial = createDungeonSandbox(1, layout, distribution, "standard", "S");
    const game = {
      ...initial,
      dungeon: {
        ...initial.dungeon!,
        questDistribution: questDistributionById("quest:cove:p001"),
        coveSampleWoundCount: 5,
      },
    };
    expect(questObjectiveProgressLine(game)).toContain("任务 XP 2/3 · 水样 5");
  });
  it("诱敌任务在没有清理巢穴时也按击杀预览，封顶三点", () => {
    const game = createDungeonSandbox(1, layout, distribution);
    const dungeon = {
      ...game.dungeon!,
      questDistribution: questDistributionById("quest:warrens:p008"),
      warrensLevelTwoQuests: CURRENT_WARRENS_LEVEL_TWO_QUESTS,
      monsterPool: { ...game.dungeon!.monsterPool!, warrensSourceVersion: "level-two-v1" as const },
      explorationSetup: { dungeonLevel: 2 as const, provisions: [], light: 5 },
      baitThemOutKills: 2,
    };
    expect(questObjectiveProgressLine({ ...game, dungeon })).toContain(
      "任务 XP 2/3 · 已击杀 Swine Skiver 2",
    );
    expect(questXpProgressShort({ ...game, dungeon: { ...dungeon, baitThemOutKills: 4 } })).toBe(
      "任务 XP 3/3",
    );
  });
  it("reads cleared rooms for scout quest", () => {
    const initial = createDungeonSandbox(1, layout, distribution, "standard", "S");
    const line = questObjectiveProgressLine(initial);
    expect(line).toContain("Scout Ahead I");
    expect(line).toContain("任务 XP 0/");
    expect(questXpProgressShort(initial)).toMatch(/^任务 XP \d+\/\d+$/);
  });
});
