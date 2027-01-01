import { expect, it } from "vitest";
import { movementRoute } from "../../src/battle/movement-route";
import { tacticalMap } from "../../src/battle/tactical-map";

const layout = {
  width: 500,
  height: 400,
  zones: new Map(
    ["A", "B", "C"].map((id, i) => [id, { x: 50 + 150 * i, y: 100, width: 40, height: 40 }]),
  ),
};
const { edges } = tacticalMap(
  [
    { id: "A", adjacent: ["B"], elevation: "normal" },
    { id: "B", adjacent: ["A", "C"], elevation: "normal", teleporter: true },
    { id: "C", adjacent: ["B"], elevation: "normal", teleporter: true },
  ],
  undefined,
  [],
);

const field = { ...layout, scale: 1, obstacles: [] };
const route = (path: string[], links = edges) =>
  movementRoute(field, layout.zones, links, path, layout.zones.get(path[0]!)!);

it("按顺序通过实际区域，正反向保留传送边", () => {
  const forward = route(["A", "B", "C"])!;
  expect(forward.knots).toEqual([...layout.zones.values()]);
  expect(forward.teleports).toEqual([false, true]);
  expect(forward.points[0]!.x).toBeCloseTo(73);
  expect(forward.points.at(-1)!.x).toBeCloseTo(325);
  expect(route(["C", "B", "A"])!.teleports).toEqual([true, false]);
});
it("不得越过缺失的边，折返保留两个方向", () => {
  expect(route(["A", "C"])).toBeUndefined();
  expect(route(["A", "B", "A"])?.keys).toHaveLength(2);
  expect(route(["A"])).toBeUndefined();
});
it("反向移动按行进方向经过印刷转角", () => {
  const bent = [
    {
      ...edges[0]!,
      via: [
        [20, 40],
        [30, 40],
      ] as const,
    },
  ];
  expect(route(["B", "A"], bent)?.knots.slice(1, 3)).toEqual([
    { x: 150, y: 160 },
    { x: 100, y: 160 },
  ]);
});
