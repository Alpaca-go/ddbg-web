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
  const dice: typeof fast.dice = [];
  const manual = fast.commands.reduce<Parameters<typeof campaignAction>[0]>((p, c) => {
    const step = campaignAction(p, c, false);
    dice.push(...step.dice);
    return step;
  }, s);
  expect({ ...fast, quickSummary: "" }).toEqual({ ...manual, dice });
  expect(fast.dice.length).toBeGreaterThan(0);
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

it("明确放弃本次怪物补给时只衔接当前回合，仍停在可用的饰品前", () => {
  for (const trinket of [false, true]) {
    const s = ready("monster", [{ face: "food", id: "f" }], trinket);
    const open = campaignAction(s, draw, true);
    const finish = campaignAction(
      open,
      {
        type: "resolveChoice",
        choiceId: open.game.battle!.pending!.choice.id,
        optionId: "continue",
      },
      true,
      "fastMonster",
    );
    expect(finish.commands.at(-1)?.type).toBe(trinket ? "moveMonsterToRange" : "playMonsterSkill");
    expect(finish.game.battle?.provisions).toEqual(s.game.battle?.provisions);
    expect(finish.revealedInitiative).toEqual(["monster"]);
  }
});
it("无补给时普通持续伤害不增加确认，可能进入死门时仍需确认", () => {
  const s = ready("hero");
  const first = campaignAction(s, draw, false);
  const b = first.game.battle!;
  const pendingChoice = b.pending!.choice;
  for (const hp of [0, 2, 3]) {
    const battle: BattleState = {
      ...b,
      entities: b.entities.map((e) =>
        e.side === "hero"
          ? {
              ...e,
              life: 10,
              wounds: 10 - hp,
              statusStacks: [{ kind: "bleed", remaining: 2, amount: 2 }],
            }
          : e,
      ),
    };
    const next = nextQuickStep(s.game, draw, {
      state: { ...first.game, battle },
      events: first.events,
      pendingChoice,
    });
    expect(next?.type).toBe(hp > 2 ? "resolveChoice" : undefined);
  }
});

it("主动合并先攻与起手补给不消耗道具，保留怪物掷骰前的干预", () => {
  const initial = ready("monster", [{ face: "food", id: "food" }]);
  const result = campaignAction(initial, draw, true, "fastDraw");
  expect(result.commands.map((c) => c.type)).toEqual([
    "drawInitiative",
    "resolveChoice",
    "prepareMonsterAction",
    "moveMonsterToRange",
  ]);
  expect(result.game.battle?.provisions).toEqual(initial.game.battle?.provisions);
  expect(result.game.battle?.monsterAction?.positioned).toBe(true);
});

it("开启续抽后仅在无待选、无可用补给、无死门时抽下一张，普通操作照常停下", () => {
  const s = ready("monster");
  const sequence = campaignAction(s, draw, true).commands;
  const edge = sequence
    .slice(0, -1)
    .reduce<Parameters<typeof campaignAction>[0]>((p, c) => campaignAction(p, c, false), s);
  const command = sequence.at(-1)!;
  const normal = campaignAction(edge, command, true);
  expect(normal.commands).toEqual(sequence);
  const next = campaignAction(edge, command, true, "autoDraw");
  expect(next.commands.slice(0, sequence.length)).toEqual(sequence);
  expect(next.commands[sequence.length]).toMatchObject(draw);
  expect(next.commands.filter((c) => c.type === "drawInitiative")).toHaveLength(2);
  const state = normal.game;
  for (const battle of [
    { ...state.battle!, provisions: [{ id: "reserve", face: "food" as const }] },
    {
      ...state.battle!,
      entities: state.battle!.entities.map((h) =>
        h.side === "hero" ? { ...h, wounds: h.life! } : h,
      ),
    },
  ]) {
    expect(
      nextQuickStep(
        edge.game,
        command,
        { state: { ...state, battle }, events: [] },
        false,
        false,
        true,
      ),
    ).toBeUndefined();
  }
});
