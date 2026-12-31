import { expect, it } from "vitest";
import { fitZones } from "../../src/battle/zone-layout";

const zone = (x: number, y: number, width = 27, height = 24) => ({ x, y, width, height });

it("紧凑板块内的四枚棋子留出焦点框，宽板块上的站位不变", () => {
  const group = zone(141.5, 283 * 0.89, 51, 78);
  const [fitted] = fitZones([group], 283, 283);
  expect(fitted!.y + group.height / 2).toBe(279);
  expect(fitted!.x).toBe(group.x);
  expect(group.y).toBe(283 * 0.89);
  expect(fitZones([group], 520, 520)).toEqual([group]);
});

it("海湾 G、J 上下相接及最暗房间 A、B 斜向相接时，按钮组互不遮挡", () => {
  for (const side of [256, 276.6, 283, 309, 342, 390]) {
    const anchors = [
      zone(0.56 * side, 0.67 * side, 51, 78),
      zone(0.56 * side, 0.89 * side, 27, 51),
      zone(0.06 * side, 0.08 * side, 51, 51),
      zone(0.17 * side, 0.17 * side),
    ];
    const groups = fitZones(anchors, side, side);
    for (const [i, a] of groups.entries()) {
      expect(Math.min(a.x, side - a.x)).toBeGreaterThanOrEqual(a.width / 2);
      expect(Math.min(a.y, side - a.y)).toBeGreaterThanOrEqual(a.height / 2);
      for (const b of groups.slice(0, i)) {
        const x = Math.abs(a.x - b.x) - (a.width + b.width) / 2;
        const y = Math.abs(a.y - b.y) - (a.height + b.height) / 2;
        expect(Math.max(x, y)).toBeGreaterThanOrEqual(2);
      }
    }
  }
});
