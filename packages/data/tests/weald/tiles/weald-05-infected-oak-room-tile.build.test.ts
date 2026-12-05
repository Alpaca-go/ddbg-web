import { expect, it } from "vitest";
import { buildWealdRoomTiles } from "../../../src/weald/tiles/room-tile-geometry.build";

const builtTiles = buildWealdRoomTiles();

it("5 号零容量 I 按 R-236", () => {
  const five = builtTiles.tiles.find((t) => t.number === 5)!;
  expect(five.zeroCapacityAreas).toEqual(["I"]);
  expect(five.areas.find((a) => a.id === "I")?.capacity).toBe(0);
});
