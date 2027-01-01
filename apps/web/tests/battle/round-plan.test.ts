import { expect, it } from "vitest";
import type { Command, EncounterState } from "@ddbg/engine";
import { trinketBattle } from "../../../../packages/engine/tests/helpers/trinket-battle";
import { campaignAction } from "../../src/dungeon-sandbox/campaign-action";
import {
  boardGame,
  canAdvanceOrder,
  commitPlannedTurn,
  planAction,
  turnPreview,
  undoPlannedAction,
  type TurnState,
} from "../../src/dungeon-sandbox/round-plan";

function start(deck: EncounterState["deck"] = ["monster", "hero"]): TurnState {
  const { state } = trinketBattle([]);
  return {
    game: {
      ...state,
      battle: {
        ...state.battle,
        provisionWindows: true,
        provisions: [{ id: "f", face: "food" }],
        encounter: { ...state.battle.encounter, deck },
      },
    },
    commands: [],
    events: [],
    eventLog: [],
    journal: { quests: [] },
    revealedInitiative: ["hero"],
    plan: null,
    planError: "",
    quickSummary: "",
  };
}
function send(s: TurnState, c: Command, quick = false): TurnState {
  return { ...s, ...planAction(s, c, quick) };
}
const attack = trinketBattle([]).command;
const move = { type: "moveHero", actorId: "h0", path: ["b"] } as const;
const change = { type: "changeStance", actorId: "h0", direction: "backward" } as const;

it("英雄预演未改动正式进度，最后一步也能撤回，重做使用相同骰点", () => {
  const s = start();
  const snapshot = structuredClone(s);
  const first = send(s, attack);
  expect(first.plan?.ready).toBe(false);
  expect(first.game).toBe(s.game);
  expect(first.commands).toBe(s.commands);
  expect(first.eventLog).toBe(s.eventLog);
  expect(first.journal).toBe(s.journal);
  expect(boardGame(first).battle?.rngCursor).toBeGreaterThan(s.game.battle!.rngCursor);
  expect(commitPlannedTurn(first)).toBe(first);
  const final = send(first, move);
  expect(final.plan?.ready).toBe(true);
  expect(final.game).toEqual(snapshot.game);
  expect(send(final, { type: "drawInitiative" })).toEqual(final);
  const undo = { ...final, ...undoPlannedAction(final) };
  expect(turnPreview(undo)).toBe(turnPreview(first));
  const clean = { ...undo, ...undoPlannedAction(undo) };
  expect(clean.plan).toBeNull();
  expect(clean).toEqual(snapshot);
  expect(send(send(clean, attack), move)).toEqual(final);
});
it("点击结束回合后一次性提交，按同一随机顺序进入下一位的补给窗口", () => {
  const s = start();
  const plan = send(send(s, change), move);
  const after = { ...plan, ...commitPlannedTurn(plan) };
  expect(after.plan).toBeNull();
  expect(after.commands.map((c) => c.type)).toEqual(["changeStance", "moveHero", "drawInitiative"]);
  expect(after.game.battle?.encounter?.turn).toMatchObject({ type: "monster" });
  expect(after.game.battle?.pending?.type).toBe("turnStartProvision");
  expect(after.revealedInitiative).toEqual(["hero", "monster"]);
  const replay = after.commands.reduce<TurnState>(
    (p, c) => ({ ...p, ...campaignAction(p, c, false) }),
    s,
  );
  expect(after).toEqual(replay);
  expect(commitPlannedTurn(after)).toBe(after);
  expect(undoPlannedAction(after)).toBe(after);
});
it("补给同样可撤销，非法动作不占用撤销步骤", () => {
  const s = start();
  const food = send(s, { type: "useProvision", provisionId: "f", targetId: "h0", effect: "heal" });
  expect(boardGame(food).battle?.provisions).toEqual([]);
  expect(food.game.battle?.provisions).toHaveLength(1);
  const invalid = send(food, { type: "drawInitiative" });
  expect(invalid.planError).toBeTruthy();
  expect(invalid.plan).toBe(food.plan);
  expect({ ...invalid, ...undoPlannedAction(invalid) }).toEqual(s);
});
it("轮末仍等确认才重洗推进，普通第四轮撤退后不再抽牌", () => {
  for (const round of [1, 4]) {
    const s = start([]);
    const b = s.game.battle!;
    s.game = { ...s.game, battle: { ...b, encounter: { ...b.encounter!, round } } };
    const plan = send(send(s, change), move);
    expect(plan.game.battle?.encounter?.round).toBe(round);
    expect(plan.plan?.ready).toBe(true);
    const done = { ...plan, ...commitPlannedTurn(plan) };
    if (round === 4) {
      expect(done.game.battle?.encounter?.turn).toMatchObject({
        type: "finished",
        outcome: "retreat",
      });
      expect(done.commands).toHaveLength(2);
    } else {
      expect(done.game.battle?.encounter?.round).toBe(2);
      expect(done.game.battle?.pending?.type).toBe("turnStartProvision");
      expect(done.revealedInitiative).toHaveLength(1);
    }
  }
});
it("怪物结束自动翻牌但不代替玩家确认，拒绝、待选效果与跨回合输入不能偷跑", () => {
  const s = start(["hero", "monster"]);
  const b = s.game.battle!;
  const monster = {
    ...s,
    game: {
      ...s.game,
      battle: {
        ...b,
        encounter: { ...b.encounter!, turn: { type: "monster" as const, actorId: "m" } },
      },
    },
  };
  const next = send(monster, { type: "finishMonsterTurn", actorId: "m" });
  expect(next.commands.map((c) => c.type)).toEqual(["finishMonsterTurn", "drawInitiative"]);
  expect(next.game.battle?.pending?.type).toBe("turnStartProvision");
  expect(canAdvanceOrder(next.game)).toBe(false);
  const pending = next.game.battle!.pending!;
  const hero = send(
    next,
    { type: "resolveChoice", choiceId: pending.choice.id, optionId: "continue" },
    true,
  );
  expect(hero.plan?.steps).toHaveLength(1);
  expect(hero.game.battle?.pending).toBe(pending);
  expect(boardGame(hero).battle?.pending).toBeNull();
});
