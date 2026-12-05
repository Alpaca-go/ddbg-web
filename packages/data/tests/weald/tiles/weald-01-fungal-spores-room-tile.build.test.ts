import { expect, it } from "vitest";
import { wealdRoomTileSchema } from "../../../src/weald/tiles/room-tile-geometry";
import { buildWealdRoomTiles } from "../../../src/weald/tiles/room-tile-geometry.build";

const builtTiles = buildWealdRoomTiles();

it("1 号 Toxic Mushrooms 绑定 C/E/F/G", () => {
  const one = builtTiles.tiles.find((t) => t.number === 1)!;
  expect(one.geometryComplete).toBe(true);
  const toxicAreas = one.specialRegions
    .filter((r) => r.effect === "toxicMushrooms")
    .map((r) => r.areaId)
    .sort();
  expect(toxicAreas).toEqual(["C", "E", "F", "G"]);
  expect(one.specialRegions.every((r) => r.runtimeReady)).toBe(true);
  expect(
    wealdRoomTileSchema.safeParse({ ...one, roomId: "room:weald:02", number: 2 }).success,
  ).toBe(false);
  expect(
    wealdRoomTileSchema.safeParse({
      ...one,
      specialRegions: one.specialRegions.map((r) => ({ ...r, effect: "precious" })),
    }).success,
  ).toBe(false);
});
