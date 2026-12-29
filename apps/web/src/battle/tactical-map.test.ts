import { expect, it } from "vitest";
import { roomTileBattleAreas } from "@ddbg/engine";
import core from "../../../../packages/data/normalized/corebox/room_tile_geometry.json";
import weald from "../../../../packages/data/normalized/extension/weald/room_tile_geometry.json";
import cove from "../../../../packages/data/normalized/extension/cove/room_tile_geometry.json";
import warrens from "../../../../packages/data/normalized/extension/warrens/room_tile_geometry.json";
import { tileAnchors, tileBends } from "./tile-anchors";
import { tacticalMap } from "./tactical-map";

const tiles = [...core.tiles, ...weald.tiles, ...cove.tiles, ...warrens.tiles];
function layout(id: string, path: string[] = []) {
  const tile = tiles.find((t) => t.id === id)!;
  // 取各包共用的印刷通行边，含核心盒传送投影。先打乱顺序，避免无意依赖数组次序。
  const areas = roomTileBattleAreas(tile as Parameters<typeof roomTileBattleAreas>[0]);
  return tacticalMap([...areas].reverse(), id, path);
}

it("所有房间只画战斗中的连接，每条边与转角都能正反向选中", () => {
  expect(tiles).toHaveLength(61);
  for (const tile of tiles) {
    const map = layout(tile.id);
    expect(map.room).toBe(tile.id);
    const printed = tile.edges
      .filter((e) => !e.blocked && !e.cornerOnly)
      .map((e) => [e.from, e.to].sort().join("-"))
      .sort();
    expect(
      map.edges
        .filter((e) => !e.teleport)
        .map((e) => e.key)
        .sort(),
      tile.id,
    ).toEqual(printed);
    for (const [edge, via] of Object.entries(tileBends[tile.id] ?? {})) {
      const [from, to] = edge.split("-") as [string, string];
      const selected = (a: string, b: string) =>
        layout(tile.id, [a, b]).edges.filter((e) => e.selected);
      const forward = selected(from, to);
      expect(forward, tile.id + " " + edge).toHaveLength(1);
      expect(selected(to, from)).toEqual(forward);
      const route = [map.points.get(from), ...via, map.points.get(to)];
      if (forward[0]!.from === to) route.reverse();
      expect(forward[0]!.line, edge).toBe(route.join(" "));
    }
  }
});

it("传送线来自战斗实时相邻关系，底图本身不能增加连接", () => {
  const id = "room_tile:darkest:06";
  const map = layout(id, ["B", "C", "H"]);
  expect(map.edges.filter((e) => e.teleport)).toHaveLength(6);
  expect(
    map.edges
      .filter((e) => e.selected)
      .map((e) => e.key)
      .sort(),
  ).toEqual(["B-C", "C-H"]);
  const isolated = Object.keys(tileAnchors[id]!).map((id) => ({
    id,
    elevation: "normal" as const,
    adjacent: [],
  }));
  expect(tacticalMap(isolated, id, ["A", "C"]).edges).toEqual([]);
  expect(tacticalMap(isolated.slice(1), id, []).room).toBeUndefined();
});

it("裂隙 D 到 G 经过 J，猪王房英雄 G 在右下方，塞壬与巨囊底边横排", () => {
  const chasm = layout("room_tile:weald:07", ["D", "J", "G"]);
  expect(chasm.edges.some((e) => e.key === "D-G")).toBe(false);
  expect(
    chasm.edges
      .filter((e) => e.selected)
      .map((e) => e.key)
      .sort(),
  ).toEqual(["D-J", "G-J"]);
  const [x, y] = layout("room_tile:warrens:10").points.get("G")!;
  expect(Math.min(x, y)).toBeGreaterThan(70);
  expect(layout("room_tile:cove:10").strips).toContain("J");
  expect(layout("room_tile:darkest:11").strips).toContain("K");
});

it("狭长底边、分隔的纵列与尖刺坑均按印刷位置定位", () => {
  const fountain = layout("room_tile:ruins:03").points;
  for (const id of ["I", "J"]) expect(fountain.get(id)![1]).toBeGreaterThan(89);
  const pit = layout("room_tile:ruins:04").points;
  expect(pit.get("S8")![1]).toBeGreaterThan(pit.get("S4")![1]);
  expect(pit.get("S10")![1]).toBeGreaterThan(pit.get("S8")![1]);
  expect(pit.get("S11")![0]).toBeCloseTo(50, -1);
  const spores = layout("room_tile:weald:01").points;
  expect(spores.get("B")![0]).toBeLessThan(spores.get("C")![0]);
  expect(spores.get("B")![1]).toBeGreaterThan(spores.get("C")![1]);
  const left = layout("room_tile:cove:11").points;
  expect(left.get("F")![1]).toBeGreaterThan(45);
  expect(left.get("I")![1]).toBeGreaterThan(78);
  const templars = layout("room_tile:darkest:09").points;
  for (const [id, x, y] of [
    ["B", 17, 17],
    ["E", 83, 17],
    ["H", 50, 50],
    ["K", 17, 83],
    ["N", 83, 83],
  ] as const) {
    expect(templars.get(id)).toEqual([x, y]);
  }
});
