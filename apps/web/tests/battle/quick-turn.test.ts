import { expect, it } from "vitest";
import { coreTrinketFreeActions, type BattleState, type GameState } from "@ddbg/engine";
import { trinketBattle } from "../../../../packages/engine/tests/helpers/trinket-battle";
import { campaignAction } from "../../src/dungeon-sandbox/campaign-action";
import { nextQuickStep } from "../../src/battle/quick-turn";

const draw = { type: "drawInitiative" } as const;
function ready(
  side: "hero" | "monster",
  provisions: BattleState["provisions"] = [],
  trinket = false,
) {
  const { state } = trinketBattle(trinket ? ["trinket:p017"] : []);
  const game: GameState = {
    ...state,
    battle: {
      ...state.battle,
      encounter: {
        ...state.battle.encounter,
        deck: [side, "hero"],
        turn: { type: "awaitingInitiative" },
      },
      provisions,
      provisionWindows: true,
    },
  };
  return {
    game,
    commands: [],
    events: [],
    eventLog: [],
    journal: { conditions: undefined, quests: [] },
    revealedInitiative: [],
  };
}
it("逐步与快速结算使用相同的命令、事件、先攻、随机游标和角色状态，不抽下一张", () => {
  const s = ready("monster");
  const fast = campaignAction(s, draw, true);
  expect(fast.commands.map((c) => c.type)).toEqual([
    "drawInitiative",
    "resolveChoice",
    "prepareMonsterAction",
    "moveMonsterToRange",
    "playMonsterSkill",
  ]);
  const manual = fast.commands.reduce<Parameters<typeof campaignAction>[0]>(
    (p, c) => campaignAction(p, c, false),
    s,
  );
  expect({ ...fast, quickSummary: "" }).toEqual(manual);
  expect(fast.revealedInitiative).toEqual(["monster"]);
  expect(fast.game.battle!.encounter!.turn.type).toBe("awaitingInitiative");
});
it("英雄只自动确认没有可用补给的单选窗口，不代为使用技能或确认其他决定", () => {
  const s = ready("hero", [
    { face: "tool", id: "t" },
    { face: "potion", id: "dungeon-quest-provision:potion:0" },
  ]);
  const manual = campaignAction(s, draw, false);
  expect(manual.game.battle!.pending?.type).toBe("turnStartProvision");
  const fast = campaignAction(s, draw, true);
  expect(fast.commands.map((c) => c.type)).toEqual(["drawInitiative", "resolveChoice"]);
  expect(fast.game.battle!.encounter?.turn).toMatchObject({ type: "hero", actions: 2 });
  expect(fast.game.battle!.provisions).toEqual(s.game.battle!.provisions);
  const pendingChoice = manual.game.battle!.pending!.choice;
  const result = { state: manual.game, events: manual.events, pendingChoice };
  expect(
    nextQuickStep(s.game, draw, { ...result, pendingChoice: { ...pendingChoice, id: "foreign" } }),
  ).toBeUndefined();
  expect(
    nextQuickStep(s.game, draw, {
      ...result,
      events: [{ type: "commandRefused", message: "拒绝" }],
    }),
  ).toBeUndefined();
});
it("满生命仍可使用食物，主动使用一颗之后也不自动结束补给窗口，怪物定位后再次停下", () => {
  const s = ready("monster", [
    { face: "food", id: "f" },
    { face: "torch", id: "t" },
  ]);
  const open = campaignAction(s, draw, true);
  expect(open.commands).toHaveLength(1);
  const used = campaignAction(
    open,
    { type: "useProvision", provisionId: "f", targetId: "h0", effect: "heal" },
    true,
  );
  expect(used.commands).toHaveLength(2);
  const choice = used.game.battle!.pending!.choice;
  const positioned = campaignAction(
    used,
    { type: "resolveChoice", choiceId: choice.id, optionId: "continue" },
    true,
  );
  expect(positioned.commands.at(-1)?.type).toBe("moveMonsterToRange");
  expect(positioned.game.battle?.monsterAction?.positioned).toBe(true);
  expect(positioned.game.battle?.provisions).toEqual([{ face: "torch", id: "t" }]);
});
it("即使没有补给，定位后也保留可用的主动饰品窗口", () => {
  const result = campaignAction(ready("monster", [], true), draw, true);
  expect(result.commands.at(-1)?.type).toBe("moveMonsterToRange");
  expect(coreTrinketFreeActions(result.game)).toContainEqual(
    expect.objectContaining({ cardId: "trinket:p017", problem: null }),
  );
});
it("输入拒绝不进入日志，确认失败不继续选招", () => {
  const s = ready("monster");
  const result = campaignAction(
    s,
    { type: "resolveChoice", choiceId: "turn-start:0", optionId: "continue" },
    true,
  );
  expect(result.commands).toBe(s.commands);
  expect(result.events.at(-1)?.type).toBe("commandRefused");
  expect(result.quickSummary).toBe("");
});
