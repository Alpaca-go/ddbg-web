import { it, expect } from "vitest";
import { clearance, distance } from "../../src/battle/arrow-geometry";
import {
  planFlights,
  pose,
  diceStyle,
  motionEnd,
  duration,
} from "../../src/battle/dice-trajectory";
const token = (x: number, y: number) => ({ x, y, width: 42, height: 42, round: true });
const hero = token(290, 518),
  enemy = token(290, 335),
  second = token(337, 335);
const board = {
  width: 630,
  height: 630,
  units: new Map([
    ["hero", hero],
    ["enemy", enemy],
    ["second", second],
  ]),
  obstacles: [hero, enemy, second, token(337, 518), { x: 315, y: 477, width: 54, height: 40 }],
};
it("从当前棋子附近向目标组投掷，避开棋子、标签和其他骰子", () => {
  for (const count of [1, 2, 6]) {
    const flights = planFlights(board, "hero", ["enemy", "second"], count, true, 0.42);
    expect(flights).toHaveLength(count);
    for (const [i, f] of flights.entries()) {
      expect(distance(f.from, hero)).toBeLessThan(40);
      expect(f.to.y).toBeLessThan(hero.y);
      for (const o of board.obstacles) expect(clearance(f.to, o)).toBeGreaterThan(f.size / 2);
      for (const other of flights.slice(0, i))
        expect(distance(f.to, other.to)).toBeGreaterThan((other.size + f.size) / 2);
    }
  }
});
it("投掷、两次回弹后直接停在指定骰面，淡出不再改变坐标和旋转", () => {
  const f = planFlights(board, "enemy", ["hero"], 1, true, 0.27)[0]!;
  const start = diceStyle.launch,
    land = start + diceStyle.flight;
  expect(pose(f, start).lift).toBe(0);
  expect(pose(f, start + 175).lift).toBe(1);
  expect(pose(f, land).lift).toBe(0);
  expect(pose(f, land + 85).lift).toBeCloseTo(0.3);
  expect(pose(f, land + 220).lift).toBeCloseTo(0.1);
  expect(pose(f, motionEnd)).toEqual(pose(f, duration));
  expect(pose(f, duration)).toMatchObject({ ...f.to, lift: 0, a: 0, b: 0 });
});
it("无目标、自身判定及边缘近距离均有可用落点", () => {
  const corner = token(22, 22);
  const scene = {
    ...board,
    units: new Map([...board.units, ["corner", corner]]),
    obstacles: [...board.obstacles, corner],
  };
  for (const [actor, target] of [
    ["corner", "corner"],
    ["missing", ""],
    ["enemy", "second"],
  ] as const) {
    const [f] = planFlights(scene, actor, [target], 1, true, 0.9);
    expect(f).toBeDefined();
    const { x, y } = f!.to;
    expect(Math.min(x, y, scene.width - x, scene.height - y)).toBeGreaterThan(f!.size / 2);
  }
});
