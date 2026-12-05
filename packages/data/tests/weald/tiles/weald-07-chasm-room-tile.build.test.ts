import { expect, it } from "vitest";
import { wealdRoomTileSchema } from "../../../src/weald/tiles/room-tile-geometry";
import { buildWealdRoomTiles } from "../../../src/weald/tiles/room-tile-geometry.build";

const builtTiles = buildWealdRoomTiles();

it("7 号零容量 H/I/J 且无 D–G", () => {
  const seven = builtTiles.tiles.find((t) => t.number === 7)!;
  expect(seven.zeroCapacityAreas).toEqual(["H", "I", "J"]);
  for (const id of ["H", "I", "J"]) {
    expect(seven.areas.find((a) => a.id === id)?.capacity).toBe(0);
  }
  const hasDG = seven.edges.some(
    (e) =>
      !e.cornerOnly &&
      !e.blocked &&
      ((e.from === "D" && e.to === "G") || (e.from === "G" && e.to === "D")),
  );
  expect(hasDG).toBe(false);
});

it("7 号完整几何不得写入 D–G 直连", () => {
  const seven = structuredClone(builtTiles.tiles.find((t) => t.number === 7)!);
  seven.edges.push({ from: "D", to: "G", cornerOnly: false, blocked: false });
  expect(wealdRoomTileSchema.safeParse(seven).success).toBe(false);
});
