import { expect, it } from "vitest";
import { wealdRoomTileSchema } from "../../../src/weald/tiles/room-tile-geometry";
import { buildWealdRoomTiles } from "../../../src/weald/tiles/room-tile-geometry.build";

const builtTiles = buildWealdRoomTiles();

it("Precious 仅核准 Stash D 区标记可运行，不开放其他房间", () => {
  const four = builtTiles.tiles.find((t) => t.number === 4)!;
  expect(four.specialRegions).toMatchObject([
    { areaId: "D", effect: "precious", runtimeReady: true },
  ]);
  expect(
    wealdRoomTileSchema.safeParse({ ...four, number: 3, roomId: "room:weald:03" }).success,
  ).toBe(false);
  expect(
    wealdRoomTileSchema.safeParse({
      ...four,
      specialRegions: four.specialRegions.map((r) => ({ ...r, effect: "clearing" })),
    }).success,
  ).toBe(false);
});
