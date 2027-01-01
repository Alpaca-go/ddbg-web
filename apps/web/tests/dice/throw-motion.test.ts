import { expect, it } from "vitest";
import { simulateThrow } from "../../src/dice/throw-motion";

it("每次从玩家一侧进入，落地后与桌面平行，骰身不越界", () => {
  for (const count of [1, 8, 16]) {
    for (const seed of [19, 233, 48391]) {
      const { frames, width, height } = simulateThrow(count, count === 1, seed);
      expect(frames[0]!.every((p) => p.y > height)).toBe(true);
      for (const [i, p] of frames.at(-1)!.entries()) {
        expect([p.a, p.b, p.z]).toEqual([0, 0, 0]);
        expect(Math.min(p.x, p.y, width - p.x, height - p.y)).toBeGreaterThan(
          count === 1 ? 48 : 33,
        );
        for (const other of frames.at(-1)!.slice(0, i))
          expect(Math.hypot(other.x - p.x, other.y - p.y)).toBeGreaterThan(69);
      }
    }
  }
});
