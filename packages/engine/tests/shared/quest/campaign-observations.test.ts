import {
  createQuestSave,
  loadQuestSave,
  createCompactQuestSave,
} from "../../../src/shared/quest/quest-save";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { applyCommand } from "../../../src/shared/core/command";
import { coreParty, coreQuestSources } from "../../helpers/core-quest";
import { expect, it } from "vitest";
import { followPartySeats, observeStatuses } from "../../../src/shared/quest/status-origins";
import type { StatusStack } from "../../../src/index";
import { trinketBattle } from "../../helpers/trinket-battle";
it("两人替补按旧英雄配对，姿态重排、新人顺序与原席位无关", () => {
  const seats = ["a", "b", "c", "d"];
  const heroes = (...ids: string[]) => ids.map((id) => ({ id }));
  expect(followPartySeats(seats, heroes("b", "a", "d", "c"))).toBe(seats);
  expect(followPartySeats(seats, heroes("b", "d", "c", "new"))).toEqual(["new", "b", "c", "d"]);
  expect(
    followPartySeats(seats, heroes("d", "b", "new-c", "new-a"), [
      { deadHeroId: "c", hero: { id: "new-c" } },
      { deadHeroId: "a", hero: { id: "new-a" } },
    ]),
  ).toEqual(["new-a", "b", "new-c", "d"]);
});
it("各堆分别追踪首次出现，倒计时不重置，清空后新堆不继承来源", () => {
  const { state } = trinketBattle([]);
  const game = (...statusStacks: StatusStack[]) => ({
    ...state,
    battle: {
      ...state.battle,
      entities: state.battle.entities.map((e) => (e.id === "h0" ? { ...e, statusStacks } : e)),
    },
  });
  const bleed = (remaining: number): StatusStack => ({ kind: "bleed", amount: 1, remaining });
  const first = observeStatuses(undefined, game(bleed(1)), [], 1);
  const paired = observeStatuses(first, game(bleed(1), bleed(2)), [], 2);
  expect(paired?.h0?.map((o) => o.step)).toEqual([1, 2]);
  const tick = observeStatuses(
    paired,
    game(bleed(1)),
    [
      {
        type: "statusTurnStarted",
        message: "",
        entityId: "h0",
        woundAmounts: [1, 1],
        stunned: false,
      },
    ],
    3,
  );
  expect(tick?.h0).toEqual([{ ...bleed(1), step: 2, skill: undefined }]);
  const cleared = observeStatuses(tick, game(), [], 4);
  expect(cleared).toBeUndefined();
  expect(observeStatuses(cleared, game(bleed(1)), [], 5)?.h0?.[0]?.step).toBe(5);
});

it("读档逐步报告已接受的命令，校验失败不会把拒绝的命令算入进度", () => {
  const start = {
    seed: 1,
    questId: "quest:p001",
    mode: "radiant" as const,
    party: coreParty.map((h) => ({ ...h, skillIds: [...h.skillIds] })),
  };
  const game = createCoreDungeonQuest(
    start.seed,
    start.questId,
    start.mode,
    start.party,
    coreQuestSources,
  );
  const first = { type: "establishImminentThreat" } as const;
  const second = { type: "rollDungeonProvisions" } as const;
  const result = applyCommand(applyCommand(game, first).state, second);
  for (const create of [createQuestSave, createCompactQuestSave]) {
    const save = create(start, [first, second], result.state, coreQuestSources);
    const seen: number[][] = [];
    const report = (n: number, total: number) => seen.push([n, total]);
    expect(loadQuestSave(save, coreQuestSources, undefined, report).game).toEqual(result.state);
    expect(seen.splice(0)).toEqual([
      [0, 2],
      [1, 2],
      [2, 2],
    ]);
    expect(() =>
      loadQuestSave({ ...save, commands: [first, first] }, coreQuestSources, undefined, report),
    ).toThrow();
    expect(seen).toEqual([
      [0, 2],
      [1, 2],
    ]);
  }
});
