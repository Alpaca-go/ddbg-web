import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { coveRoomTileGeometryFileSchema } from "../../../src/cove/tiles/room-tile-geometry";
import {
  loadNormalizedCoveRoomTileGeometry,
  loadNormalizedCoveRoomTiles,
  writeNormalizedCoveRoomTileGeometry,
} from "../../../src/cove/write";

const read = (file: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../../${file}`, import.meta.url), "utf8")) as unknown;

if (process.env.WRITE_NORMALIZED === "1") writeNormalizedCoveRoomTileGeometry();

const built = loadNormalizedCoveRoomTileGeometry();
const catalog = loadNormalizedCoveRoomTiles();

describe("Cove 十二张板块几何（v3 审阅稿，R-048 停点）", () => {
  it("重建结果与提交的 normalized 文件一致", () => {
    expect(
      coveRoomTileGeometryFileSchema.parse(
        read("normalized/extension/cove/room_tile_geometry.json"),
      ),
    ).toEqual(built);
  });

  it("身份字段与 room_tile_catalog 对齐", () => {
    expect(built.tiles).toHaveLength(12);
    for (const tile of built.tiles) {
      const catalogTile = catalog.tiles.find((entry) => entry.id === tile.id)!;
      expect(catalogTile.name).toBe(tile.name);
      expect(catalogTile.rawId).toBe(tile.rawId);
      expect(catalogTile.source).toEqual(tile.source);
      expect(catalogTile.boss).toBe(tile.boss);
    }
  });

  it("geometryVerified：01–06、08–12 已签，07 待示意图；准入仍停点", () => {
    for (const tile of built.tiles) {
      if (tile.number === 7) expect(tile.geometryVerified).toBe(false);
      else expect(tile.geometryVerified).toBe(true);
      expect(tile.geometryComplete).toBe(false);
      expect(tile.usable).toBe(false);
      expect(tile.runtimeReady).toBe(false);
      expect(tile.deployment.printReview).toBe("pending");
      expect(tile.deployment.markers).toEqual([]);
      expect(tile.unresolvedMarkers).toEqual([]);
    }
  });

  it("07 号 B 容量 4，含 F–J 边、无 B–D", () => {
    const tile = built.tiles.find((entry) => entry.number === 7)!;
    expect(tile.areas.find((area) => area.id === "B")?.capacity).toBe(4);
    const has = (a: string, b: string) =>
      tile.edges.some(
        (edge) =>
          !edge.blocked &&
          ((edge.from === a && edge.to === b) || (edge.from === b && edge.to === a)),
      );
    expect(has("F", "J")).toBe(true);
    expect(has("B", "D")).toBe(false);
  });

  it("08 号 G–J 共边、无 G–K", () => {
    const tile = built.tiles.find((entry) => entry.number === 8)!;
    const has = (a: string, b: string) =>
      tile.edges.some(
        (edge) =>
          !edge.blocked &&
          ((edge.from === a && edge.to === b) || (edge.from === b && edge.to === a)),
      );
    expect(has("G", "J")).toBe(true);
    expect(has("G", "K")).toBe(false);
    expect(has("H", "K")).toBe(true);
    expect(has("I", "L")).toBe(true);
    expect(has("K", "L")).toBe(true);
  });

  it("12 号无 D–G、F–G；H 容量 2", () => {
    const tile = built.tiles.find((entry) => entry.number === 12)!;
    const has = (a: string, b: string) =>
      tile.edges.some(
        (edge) =>
          !edge.blocked &&
          ((edge.from === a && edge.to === b) || (edge.from === b && edge.to === a)),
      );
    expect(tile.areas.find((area) => area.id === "H")?.capacity).toBe(2);
    expect(has("D", "G")).toBe(false);
    expect(has("F", "G")).toBe(false);
    expect(has("D", "E")).toBe(true);
    expect(has("E", "F")).toBe(true);
  });

  it("05 号零容量 A、D", () => {
    const tile = built.tiles.find((entry) => entry.number === 5)!;
    expect(tile.zeroCapacityAreas).toEqual(["A", "D"]);
    expect(tile.areas.find((area) => area.id === "A")?.capacity).toBe(0);
    expect(tile.areas.find((area) => area.id === "D")?.capacity).toBe(0);
  });
});
