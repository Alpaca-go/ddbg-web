import { describe, expect, it } from "vitest";
import { applyCommand, type GameState } from "../../../src/shared/core/command";
import { roomDistributionSchema } from "../../../../data/src/shared/quests/dungeon-layout";
import { basicQuests } from "../../../../data/src/shared/quests/basic-quests";
import { coreQuestSources } from "../../helpers/core-quest";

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
      trinkets: {
        ...coreQuestSources.catalog.trinkets!,
        held: [{ cardId: "trinket:p001", heroId: "h0", face: "upright", tainted: true }],
      },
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
  it("第一名英雄处理完后，先询问下一名仍持有污染饰品的英雄", () => {
    const state = hamletTaintedState();
    const d = state.dungeon!;
    const pool = d.trinkets!;
    const result = applyCommand(
      {
        ...state,
        dungeon: {
          ...d,
          heroes: [...d.heroes, { ...d.heroes[0]!, id: "h1", stance: "defensive" }],
          trinkets: {
            ...pool,
            held: [
              ...pool.held,
              { cardId: "trinket:p002", heroId: "h1", face: "upright", tainted: true },
            ],
          },
        },
      },
      { type: "resolveChoice", choiceId: d.pending!.id, optionId: "remove-shuffle" },
    );
    expect(result.pendingChoice?.id).toMatch(/^cove-tainted-return:.*:h1$/);
    expect(result.state.dungeon?.trinkets?.deck).toContain("trinket:p001");
    expect(result.state.dungeon?.trinkets?.deck).not.toContain("trinket:p002");
    expect(result.state.dungeon?.hamletReturn).toMatchObject({
      phase: "taintedTrinkets",
      convertedHeroIds: [],
      taintedTrinketResolvedHeroIds: ["h0"],
    });
  });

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
