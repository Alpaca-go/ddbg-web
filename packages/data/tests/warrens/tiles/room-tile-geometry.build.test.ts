import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  warrensRoomTileGeometryFileSchema,
  warrensRoomTileSchema,
} from "../../../src/warrens/tiles/room-tile-geometry";
import {
  assertWarrensTilesPackIsolated,
  buildWarrensRoomTiles,
} from "../../../src/warrens/tiles/room-tile-geometry.build";
import { writeNormalizedWarrensRoomTiles } from "../../../src/warrens/write";
import { cardContentPack } from "../../../src/shared/content-packs";
import { printSourceIcon } from "../../../src/shared/print-icons";

const read = (file: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../../${file}`, import.meta.url), "utf8")) as unknown;

if (process.env.WRITE_NORMALIZED === "1") writeNormalizedWarrensRoomTiles();

const built = buildWarrensRoomTiles();

describe("Warrens 十二面板块几何（Kyries 2026-11-29 审阅稿）", () => {
  it("重建结果与提交的 normalized 文件一致", () => {
    expect(
      warrensRoomTileGeometryFileSchema.parse(
        read("normalized/extension/warrens/room_tile_geometry.json"),
      ),
    ).toEqual(built);
  });

  it("十二面角标与 FRONT 奇数 / BACK 偶数装订一致", () => {
    for (const tile of built.tiles) {
      const face = tile.number % 2 === 1 ? "front" : "back";
      expect(tile.source.face).toBe(face);
      expect(tile.source.page).toBe(Math.ceil(tile.number / 2));
    }
  });

  it("1–9 普通面可入池；10–12 Boss 面 poolEligible=false", () => {
    for (const tile of built.tiles) {
      if (tile.number <= 9) {
        expect(tile.boss).toBeUndefined();
        expect(tile.poolEligible).toBeUndefined();
      } else {
        expect(tile.boss).toBe(true);
        expect(tile.poolEligible).toBe(false);
      }
    }
  });

  it("geometryVerified、geometryComplete 与 usable 均为 true", () => {
    for (const tile of built.tiles) {
      expect(tile.geometryVerified).toBe(true);
      expect(tile.geometryComplete).toBe(true);
      expect(tile.usable).toBe(true);
    }
  });

  it("星标 specialRegions 一律 runtimeReady=false", () => {
    for (const tile of built.tiles) {
      for (const region of tile.specialRegions) {
        expect(region.runtimeReady).toBe(false);
      }
    }
  });

  it("核对稿锚点：01 A/B=5；02 J=5 K=3；04 G=3；09/10 合并 G；11 A–F；12 B=5 E=3", () => {
    const cap = (n: number, id: string) =>
      built.tiles.find((t) => t.number === n)!.areas.find((a) => a.id === id)!.capacity;
    expect(cap(1, "A")).toBe(5);
    expect(cap(1, "B")).toBe(5);
    expect(cap(2, "J")).toBe(5);
    expect(cap(2, "K")).toBe(3);
    expect(cap(4, "G")).toBe(3);
    expect(cap(10, "B")).toBe(5);
    expect(
      built.tiles.find((tile) => tile.number === 10)?.specialRegions.map((region) => region.areaId),
    ).toEqual(["E", "F"]);
    expect(
      built.tiles
        .find((t) => t.number === 9)!
        .areas.map((a) => a.id)
        .sort()
        .join(),
    ).not.toContain("I");
    expect(
      built.tiles
        .find((t) => t.number === 10)!
        .areas.map((a) => a.id)
        .sort()
        .join(),
    ).not.toContain("I");
    const eleven = built.tiles.find((t) => t.number === 11)!;
    expect(eleven.areas).toHaveLength(11);
    expect(eleven.edges.some((e) => !e.cornerOnly && e.from === "A" && e.to === "F")).toBe(true);
    expect(eleven.deployment.monsters.aggressive).toBe("G");
    expect(eleven.deployment.heroes.aggressive).toBe("I");
    expect(cap(12, "B")).toBe(5);
    expect(cap(12, "E")).toBe(3);
    expect(
      built.tiles.find((tile) => tile.number === 12)?.specialRegions.map((r) => r.areaId),
    ).toEqual(["E"]);
  });

  it("02 转角 G–H / G–J 为 cornerOnly", () => {
    const two = built.tiles.find((t) => t.number === 2)!;
    const corners = two.edges
      .filter((e) => e.cornerOnly)
      .map((e) => `${e.from}-${e.to}`)
      .sort();
    expect(corners).toEqual(["G-H", "G-J"]);
  });

  it("未选 Warrens 时包隔离校验通过", () => {
    assertWarrensTilesPackIsolated();
    for (const tile of built.tiles) {
      expect(cardContentPack({ id: tile.roomId })).toBe("warrens");
    }
  });

  it("错误几何会被 schema 拒绝", () => {
    const one = built.tiles[0]!;
    expect(
      warrensRoomTileSchema.safeParse({
        ...one,
        edges: [...one.edges, { from: "A", to: "B", cornerOnly: false, blocked: true }],
      }).success,
    ).toBe(false);
    expect(
      warrensRoomTileSchema.safeParse({
        ...one,
        specialRegions: [
          {
            areaId: "A",
            iconId: printSourceIcon("extension/weald/raw/room.json:room:weald:p004:front:30"),
            effect: "printedOrangeStar",
            status: "confirmed",
            printedText: "x",
            runtimeReady: true,
          },
        ],
      }).success,
    ).toBe(false);
  });
});
