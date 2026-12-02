import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  wealdRoomTileGeometryFileSchema,
  wealdRoomTileSchema,
} from "../../../src/weald/tiles/room-tile";
import { cardContentPack } from "../../../src/shared/content-packs";
import {
  assertWealdRoomsPackIsolated,
  buildWealdRoomTiles,
} from "../../../src/weald/tiles/room-tile.build";

const read = (file: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../../${file}`, import.meta.url), "utf8")) as unknown;

const builtTiles = buildWealdRoomTiles();

describe("Weald 板块几何与部署（R-234–R-239、包隔离）", () => {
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

  it("1 号 Toxic 绑定 C/E/F/G；7 号零容量 H/I/J 且无 D–G", () => {
    const one = builtTiles.tiles.find((t) => t.number === 1)!;
    const seven = builtTiles.tiles.find((t) => t.number === 7)!;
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

  it("5 号零容量 I 与真菌放置按 R-236", () => {
    const five = builtTiles.tiles.find((t) => t.number === 5)!;
    expect(five.zeroCapacityAreas).toEqual(["I"]);
    expect(five.areas.find((a) => a.id === "I")?.capacity).toBe(0);
    const three = builtTiles.tiles.find((t) => t.number === 3)!;
    expect(three.necroticFungusAreas).toEqual(["B", "G"]);
    const eight = builtTiles.tiles.find((t) => t.number === 8)!;
    expect(eight.necroticFungusAreas).toEqual(["C", "E"]);
  });

  it("未选 Weald 时核心 sources 不得误用当地房间", () => {
    assertWealdRoomsPackIsolated();
    for (const tile of builtTiles.tiles) {
      expect(cardContentPack({ id: tile.roomId })).toBe("weald");
      expect(tile.usable).toBe(false);
    }
  });

  it("7 号完整几何不得写入 D–G 直连", () => {
    const seven = structuredClone(builtTiles.tiles.find((t) => t.number === 7)!);
    seven.edges.push({ from: "D", to: "G", cornerOnly: false, blocked: false });
    expect(wealdRoomTileSchema.safeParse(seven).success).toBe(false);
  });
});
