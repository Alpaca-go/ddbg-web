import { expect, it } from "vitest";
import { assignOwner, seatOwner, splitSeats, validPlayers } from "../../src/shared/table-players";
import { handoff } from "../../src/dungeon-sandbox/handoff";
import { trinketBattle } from "../../../../packages/engine/tests/helpers/trinket-battle";

it("同屏一至四人分配四席，去除空白后拒绝重名、空名、空席和未分配玩家", () => {
  for (const n of [1, 2, 3, 4]) expect(validPlayers(splitSeats(n))).toBe(true);
  expect(seatOwner(splitSeats(1), 1)).toBeUndefined();
  expect(splitSeats(2).owners).toEqual([0, 1, 0, 1]);
  expect(assignOwner(splitSeats(2), 1, 0)).toEqual([0, 0, 0, 1]);
  expect(assignOwner(splitSeats(4), 1, 0)).toEqual([1, 0, 2, 3]);
  expect(validPlayers({ names: ["甲", "乙"], owners: [0, 1, 1, 1] })).toBe(true);
  for (const names of [
    ["甲", " 甲 "],
    ["", "乙"],
    ["甲", " ".repeat(12)],
  ]) {
    expect(validPlayers({ ...splitSeats(2), names })).toBe(false);
  }
  for (const owners of [
    [1, 0],
    [0, 0, 0, 0],
    [2, 0, 0, 1],
    [1.5, 1, 0, 0],
  ]) {
    expect(validPlayers({ ...splitSeats(2), owners })).toBe(false);
  }
});
it("英雄根据初始席位交接，怪物落点由待选指定的英雄决定，公共补给提示全队", () => {
  const { state } = trinketBattle([]);
  const table = { names: ["甲", "乙"], owners: [1, 0, 0, 1] };
  const journal = { quests: [], seats: ["h1", "h2", "h0", "h3"] };
  expect(handoff(state, journal, table)?.text).toBe("甲 · 十字军");
  const choice = { id: "choice", prompt: "", options: [], actorId: "h1" };
  expect(
    handoff(
      { ...state, battle: { ...state.battle, pending: { type: "monsterMove", choice } } },
      journal,
      table,
    )?.text,
  ).toContain("乙 · ");
  const shared = {
    ...state,
    battle: {
      ...state.battle,
      pending: {
        type: "turnStartProvision" as const,
        actorId: "h1",
        choice: { ...choice, actorId: "party" },
      },
    },
  };
  expect(handoff(shared, journal, table)?.text).toBe("全队 · 补给");
  expect(handoff(shared, journal, splitSeats(1))).toBeUndefined();
});
