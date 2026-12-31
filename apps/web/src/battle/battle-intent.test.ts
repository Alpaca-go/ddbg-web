import { finalPreparationFixture } from "../../../../packages/engine/tests/helpers/final-preparation";
import { battleStep } from "./battle-step";
import { createBattleState, type PendingChoice, type GameState } from "@ddbg/engine";
import { expect, it, vi } from "vitest";
import { battleIntent, previewAction } from "./battle-intent";

const game = createBattleState(20, {
  light: 5,
  skills: [],
  entities: [],
  areas: [
    { id: "I1", adjacent: ["I3"], elevation: "normal", capacity: 1 },
    { id: "I2", adjacent: [], elevation: "normal", capacity: 1 },
    { id: "I3", adjacent: ["I1"], elevation: "normal", capacity: 1 },
  ],
});
it("待选决定优先于移动，不能在相邻但不在选项中的区域提交", () => {
  const choice: PendingChoice = {
    id: "monster-move:1",
    prompt: "选择落点",
    options: [{ id: "I3", label: "I3" }],
  };
  const state: GameState = {
    ...game,
    battle: { ...game.battle!, pending: { type: "invokerMove", actorId: "monster", choice } },
  };
  const send = vi.fn(),
    setPath = vi.fn();
  const { board } = battleIntent(
    state,
    "move",
    undefined,
    { ids: [] },
    vi.fn(),
    [],
    setPath,
    choice,
    send,
  );
  expect(board.area("I1").choose).toBeUndefined();
  expect(board.area("I2").choose).toBeUndefined();
  expect(send).not.toHaveBeenCalled();
  board.area("I3").choose!();
  expect(send).toHaveBeenCalledExactlyOnceWith({
    type: "resolveChoice",
    choiceId: choice.id,
    optionId: "I3",
  });
  expect(setPath).not.toHaveBeenCalled();
});

it("试选只返回拒绝原因，不修改游戏、随机数或透露试算状态", () => {
  const before = structuredClone(game);
  const command = { type: "moveHero", actorId: "hero-0", path: ["I2"] } as const;
  const preview = previewAction(game, command);
  expect(preview.reason).toBeTruthy();
  expect(preview.reason).not.toContain("hero-0");
  expect(preview).toEqual({ command, reason: expect.any(String), mustMove: false });
  expect(game).toEqual(before);
});

it("强制位移从被推角色起算，保留已走的路径，只能选择待选分支", () => {
  const choice: PendingChoice = {
    id: "push",
    prompt: "选择落点",
    actorId: "source",
    options: [
      { id: "I4", label: "I4" },
      { id: "I5", label: "I5" },
    ],
  };
  const entity = {
    side: "monster",
    hero: null,
    wounds: 0,
    dodge: 0,
    skillIds: [],
    guard: false,
    dead: false,
    bleed: [],
    blight: [],
  } as const;
  const state: GameState = {
    ...game,
    battle: {
      ...game.battle!,
      areas: [["I2", "I3"], ["I1"], ["I1", "I4", "I5"], ["I3"], ["I3"]].map((adjacent, i) => ({
        id: "I" + (i + 1),
        elevation: "normal",
        adjacent,
      })),
      entities: [
        { ...entity, id: "source", areaId: "I2" },
        { ...entity, id: "target", areaId: "I1" },
      ],
      shuffleIntents: [
        { entityId: "target", relativeToId: "source", move: { direction: "push", distance: 2 } },
      ],
      pending: { type: "shuffleArea", choice, path: ["I3"] },
    },
  };
  const { board } = battleIntent(
    state,
    "move",
    undefined,
    { ids: [] },
    vi.fn(),
    [],
    vi.fn(),
    choice,
    vi.fn(),
  );
  expect(board.path).toEqual(["I1", "I3"]);
  expect(board.area("I2").choose).toBeUndefined();
  expect(board.area("I4").choose).toBeTypeOf("function");
});

it("只有工具时仍保留回合开始的待选决定，提示不引导玩家免费使用工具", () => {
  const choice = {
    id: "turn-start:1",
    prompt: "结算",
    options: [{ id: "continue", label: "结算回合开始效果" }],
  };
  const start = {
    ...game.battle!,
    pending: { type: "turnStartProvision", actorId: "hero", choice } as const,
  };
  expect(battleStep({ ...start, provisions: [{ id: "a", face: "tool" }] }).hint).toContain(
    "仅剩工具，当前不能直接使用",
  );
  expect(battleStep({ ...start, provisions: [{ id: "a", face: "food" }] }).hint).toContain(
    "使用补给（不耗行动）",
  );
  expect(battleStep({ ...start, provisions: [] }).hint).toContain("补给已用完");
});

it.each([
  ["quest:p016", ["ancestor1", "gestatingHeart"]],
  ["quest:p017", ["ancestor2", "gestatingHeart"]],
  ["quest:p018", ["ancestor1", "ancestor2"]],
] as const)("%s 的最终战跳过对应形态，最后一战显示 3 / 3", (id, completedForms) => {
  const base = finalPreparationFixture(id);
  const state: GameState = {
    ...base,
    battle: game.battle!,
    dungeon: {
      ...base.dungeon!,
      phase: "inBattle",
      finalFormSequence: { status: "fighting", completedForms },
    },
  };
  const { board } = battleIntent(
    state,
    "skills",
    undefined,
    { ids: [] },
    vi.fn(),
    [],
    vi.fn(),
    undefined,
    vi.fn(),
  );
  expect(board.phase).toEqual({ current: 3, total: 3 });
});
