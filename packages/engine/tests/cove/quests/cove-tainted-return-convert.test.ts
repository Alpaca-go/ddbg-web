import { describe, expect, it } from "vitest";
import { applyCommand, type GameState } from "../../../src/shared/core/command";
import { roomDistributionSchema } from "../../../../data/src/core/tiles/dungeon-layout";
import { basicQuests } from "../../../../data/src/core/quests/basic-quests";
import { coreQuestSources } from "../../helpers/core-quest";
import { createLootState } from "../../../src/shared/trinkets/loot";

function hamletTaintedState(): GameState {
  const quest = basicQuests.find((q) => q.id === "quest:cove:p015")!;
  const conditions = coreQuestSources.catalog.conditions;
  return {
    seed: 3,
    dungeon: {
      phase: "returning",
      contentPacks: ["core", "cove"],
      questDistribution: roomDistributionSchema.parse(quest.distribution),
      questSummary: { questId: "quest:cove:p015" },
      decision: 1,
      cursor: 0,
      heroes: [
        {
          id: "h0",
          hero: "CRUSADER",
          heroStatId: "hero_stat:core:h01:p001:front",
          level: 1,
          dead: false,
          stress: 0,
          skillIds: [],
          stance: "aggressive",
        },
      ],
      conditions,
      trinkets: { ...createLootState(), held: [{ cardId: "trinket:p027", heroId: "h0", face: "upright", tainted: true }] },
      hamletReturn: {
        phase: "taintedTrinkets",
        order: ["h0"],
        convertedHeroIds: [],
        resolveRoles: { h0: "virtue" },
        taintedTrinketResolvedHeroIds: [],
      },
      pending: {
        id: "cove-tainted-return:1:h0",
        prompt: "污染饰品",
        options: [
          { id: "purify-keep", label: "净化" },
          { id: "remove-shuffle", label: "移除" },
          { id: "defer", label: "暂不" },
        ],
      },
    },
  } as unknown as GameState;
}

describe("p015 污染饰品回村", () => {
  it("最后一名英雄暂不处理后进入意志转换", () => {
    const result = applyCommand(hamletTaintedState(), {
      type: "resolveChoice",
      choiceId: "cove-tainted-return:1:h0",
      optionId: "defer",
    });
    expect(result.pendingChoice).toBeUndefined();
    const hr = result.state.dungeon!.hamletReturn!;
    expect(hr.taintedTrinketResolvedHeroIds).toContain("h0");
    expect(
      hr.convertedHeroIds.includes("h0") ||
        result.state.dungeon!.pending?.id.startsWith("hamlet-quirk:"),
    ).toBe(true);
  });
});