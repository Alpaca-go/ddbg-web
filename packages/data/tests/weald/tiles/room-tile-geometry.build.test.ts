import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  wealdRoomTileGeometryFileSchema,
  wealdRoomTileSchema,
} from "../../../src/weald/tiles/room-tile-geometry";
import { cardContentPack } from "../../../src/shared/content-packs";
import {
  assertWealdRoomsPackIsolated,
  buildWealdRoomTiles,
} from "../../../src/weald/tiles/room-tile-geometry.build";
import { writeNormalizedWealdRooms } from "../../../src/weald/write";

const read = (file: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../../${file}`, import.meta.url), "utf8")) as unknown;

if (process.env.WRITE_NORMALIZED === "1") writeNormalizedWealdRooms();

const builtTiles = buildWealdRoomTiles();

describe("Weald 板块几何与部署（–包隔离）", () => {
  it("重建板块与发布目录一致", () => {
    expect(
      wealdRoomTileGeometryFileSchema.parse(
        read("normalized/extension/weald/room_tile_geometry.json"),
      ),
    ).toEqual(builtTiles);
  });

  it("板块印刷面和区域引用必须真实且不重复", () => {
    const front = builtTiles.tiles[0]!;
    const back = builtTiles.tiles[1]!;
    for (const change of [
      { rawId: "dungeon_tile:weald:p002" },
      { source: { ...front.source, file: back.source.file } },
      { specialRegions: [{ ...front.specialRegions[0], areaId: "unknown" }] },
      {
        deployment: {
          ...front.deployment,
          markers: [{ ...front.deployment.markers[0], areaId: "unknown" }],
        },
      },
    ]) {
      expect(wealdRoomTileSchema.safeParse({ ...front, ...change }).success).toBe(false);
    }
    expect(
      wealdRoomTileGeometryFileSchema.safeParse({
        ...builtTiles,
        tiles: builtTiles.tiles.map((tile) =>
          tile.id === back.id ? { ...back, rawId: front.rawId, source: front.source } : tile,
        ),
      }).success,
    ).toBe(false);
  });

  it("1–9 号通路／角点计数与裁定一致", () => {
    const expectCounts = (number: number, passages: number, corners: number, complete: boolean) => {
      const tile = builtTiles.tiles.find((t) => t.number === number)!;
      expect(tile.edges.filter((e) => !e.blocked && !e.cornerOnly)).toHaveLength(passages);
      expect(tile.edges.filter((e) => e.cornerOnly)).toHaveLength(corners);
      expect(tile.geometryComplete).toBe(complete);
    };
    expectCounts(1, 11, 2, true);
    expectCounts(2, 10, 3, true);
    expectCounts(3, 12, 3, true);
    expectCounts(4, 10, 2, true);
    expectCounts(5, 12, 8, true);
    expectCounts(6, 9, 2, true);
    expectCounts(7, 15, 4, true);
    expectCounts(8, 11, 4, true);
    expectCounts(9, 6, 4, true);
  });

  it("3 号与 8 号真菌位置", () => {
    const three = builtTiles.tiles.find((t) => t.number === 3)!;
    expect(three.necroticFungusAreas).toEqual(["B", "G"]);
    const eight = builtTiles.tiles.find((t) => t.number === 8)!;
    expect(eight.necroticFungusAreas).toEqual(["C", "E"]);
  });

  it("未选 Weald 时核心 sources 不得误用当地房间", () => {
    assertWealdRoomsPackIsolated();
    for (const tile of builtTiles.tiles) {
      expect(cardContentPack({ id: tile.roomId })).toBe("weald");
      expect(tile.usable).toBe(true);
    }
  });
});
