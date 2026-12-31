import "../dungeon-sandbox/web-catalogs";
import { expect, it } from "vitest";
import { createCoreDungeonQuest, type GameState } from "@ddbg/engine";
import {
  basicQuests,
  questPrintedXpCap,
} from "../../../../packages/data/src/shared/quests/basic-quests";
import { summarizeDungeonQuest } from "../../../../packages/engine/src/shared/dungeon/dungeon-quest";
import { coreParty } from "../../../../packages/engine/tests/helpers/core-quest";
import { taskSources } from "../../src/dungeon-sandbox/task-sources";
import { questReward } from "../../src/dungeon-sandbox/quest-setup/quest-card-field";
import {
  questObjectiveProgressLine,
  questSettlementLine,
} from "../../src/shared/quest-objective-line";

function coveExit(id: string): GameState {
  const game = createCoreDungeonQuest(2, id, "radiant", coreParty, taskSources, true, "full", [
    "core",
    "cove",
  ]);
  const d = game.dungeon!;
  const objective = d.rooms.find((room) => room.kind === "objective")!;
  return {
    ...game,
    dungeon: {
      ...d,
      phase: "exited",
      pending: null,
      rooms: d.rooms.map((room) =>
        room === objective ? { ...room, revealed: true, cleared: true } : room,
      ),
    },
  };
}

it.each([
  [0, 0],
  [1, 0],
  [2, 1],
  [5, 2],
  [6, 3],
] as const)("取 %i 份水样，印刷上限、探索和结算一致，获得 %i XP", (samples, xp) => {
  const id = "quest:cove:p001";
  const quest = basicQuests.find((q) => q.id === id)!;
  expect(questPrintedXpCap(quest)).toBe(3);
  expect(questReward(quest)).toContain("每 2 份水样得 1 XP");
  const initial = coveExit(id);
  const game = { ...initial, dungeon: { ...initial.dungeon!, coveSampleWoundCount: samples } };
  expect(questObjectiveProgressLine(game)).toContain(`任务 XP ${xp}/3 · 水样 ${samples}`);
  const result = summarizeDungeonQuest(game).state.dungeon!;
  expect(result.questSummary).toMatchObject({
    sampleWoundCount: samples,
    xpPerHero: xp,
    stagecoachXp: xp,
  });
  expect(questSettlementLine(result, quest.xpKind)).toContain(`水样 ${samples} 份`);
});

it.each([
  ["quest:cove:p014", "coveShipwreckIdolCount", "每找到 1 个神像", "已找到神像"],
  ["quest:cove:p015", "coveCleansedTrinketCount", "每净化 1 件饰品", "已净化饰品"],
] as const)("%s 清房与获得任务物品分别统计", (id, field, goal, action) => {
  const quest = basicQuests.find((q) => q.id === id)!;
  expect(questReward(quest)).toContain(goal + "得 1 XP");
  const initial = coveExit(id);
  for (const count of [0, 1]) {
    const game = { ...initial, dungeon: { ...initial.dungeon!, [field]: count } };
    expect(questObjectiveProgressLine(game)).toContain(`任务 XP ${count}/3 · ${action} ${count}`);
    const result = summarizeDungeonQuest(game).state.dungeon!;
    expect(result.questSummary).toMatchObject({ xpPerHero: count, stagecoachXp: count });
    expect(questSettlementLine(result, quest.xpKind)).toContain(
      `已清理 1 间房 · ${action} ${count}`,
    );
  }
});

it("核心盒与三个地点的任务对比保留获奖条件和卡面经验上限", () => {
  for (const quest of basicQuests) {
    const brief = questReward(quest);
    expect(brief, quest.name).not.toMatch(/undefined|NaN|[0-9]\.[0-9]+ XP/);
    if (quest.xpKind === "flat") {
      expect(brief, quest.name).toContain("每名英雄与驿站各得 " + quest.flatXp + " XP");
      continue;
    }
    const cap = quest.xpKind === "broughtBack" ? 3 : questPrintedXpCap(quest);
    expect(brief, quest.name).toContain("上限 " + cap + " XP");
    expect(brief, quest.name).toContain("得 1 XP");
  }
});
