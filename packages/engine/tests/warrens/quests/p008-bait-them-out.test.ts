import { expect, it } from "vitest";
import { baitThemOutQuest } from "../../../../data/src/warrens/quests/p008-bait-them-out";
import { applyCommand } from "../../../src/shared/core/command";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { coreParty, coreQuestSources } from "../../helpers/core-quest";
import { prepareBaitThemOutDeck } from "../../../src/warrens/quests/p008-bait-them-out";
import { WARRENS_LEVEL_TWO_MONSTER_INSTANCES } from "../../../src/warrens/monsters/monster-pool";

it("开局在常规补给之外加入三份食物，不增加骰子消耗", () => {
  const fixture = createCoreDungeonQuest(1, "quest:p001", "radiant", coreParty, coreQuestSources);
  const bait = {
    ...fixture,
    dungeon: { ...fixture.dungeon!, questDistribution: baitThemOutQuest.distribution },
  };
  const takeProvisions = (initial: typeof fixture) => {
    let result = applyCommand(initial, { type: "rollDungeonProvisions" });
    while (result.pendingChoice) {
      result = applyCommand(result.state, {
        type: "resolveChoice",
        choiceId: result.pendingChoice.id,
        optionId: "torch",
      });
    }
    expect(result.state.dungeon?.phase).toBe("ready");
    return result.state;
  };
  const normal = takeProvisions(fixture).dungeon!;
  const extra = takeProvisions(bait).dungeon!;
  expect(extra.cursor).toBe(normal.cursor);
  expect(extra.explorationSetup?.provisions).toEqual([
    ...normal.explorationSetup!.provisions,
    { id: "dungeon-quest-starting-food:0", face: "food" },
    { id: "dungeon-quest-starting-food:1", face: "food" },
    { id: "dungeon-quest-starting-food:2", face: "food" },
  ]);
});

it.each([
  [1, 2],
  [4, 2],
  [5, 3],
  [8, 3],
  [9, 0],
  [10, 0],
])("增援骰 %i 部署 %i 只普通或小型怪物，跳过的两格怪保留在牌堆", (roll, count) => {
  const [large, otherLarge] = WARRENS_LEVEL_TWO_MONSTER_INSTANCES;
  const normal = ["a", "b", "c"].map((instanceId) => ({
    instanceId,
    cardId: "monster_medium:p050",
    stanceSlots: 1 as const,
    edge: "front" as const,
    verified: true,
  }));
  const deck = [large!, normal[0]!, otherLarge!, ...normal.slice(1)];
  const result = prepareBaitThemOutDeck(deck, roll);
  expect(result.selected[0]?.cardId).toBe("monster_medium:warrens:p018");
  expect(result.selected.slice(1)).toEqual(normal.slice(0, count));
  expect(result.remaining).toEqual(
    deck.filter(
      ({ instanceId }) => !normal.slice(0, count).some((card) => card.instanceId === instanceId),
    ),
  );
});
