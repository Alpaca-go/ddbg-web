import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { roomTileBattleAreas } from "@ddbg/engine";
import geometry from "../../../../packages/data/normalized/corebox/room_tile_geometry.json";
import { tacticalMap } from "../../src/battle/tactical-map";
import { TileWall } from "../../src/battle/tile-wall";

it("仪式厅在 E/F 中间提示黑墙，预览不生成通路，示意图及其他板块不显示", () => {
  const tile = geometry.tiles.find((t) => t.name === "Ritual Chamber")!;
  const areas = roomTileBattleAreas(tile as Parameters<typeof roomTileBattleAreas>[0]);
  const map = tacticalMap(areas, tile.id, ["E", "F"]);
  expect(map.edges.some((e) => e.selected)).toBe(false);
  expect(map.edges.some((e) => e.from === "F" || e.to === "F")).toBe(false);
  expect(map.wall).toMatchObject({ x: 56, y: 44.5 });
  expect(renderToStaticMarkup(<TileWall wall={map.wall} />)).toContain(
    "E 与 F 之间有黑墙，不能直接移动",
  );
  expect(tacticalMap(areas.slice(1), tile.id, []).wall).toBeUndefined();
  const connected = areas.map((a) => (a.id === "F" ? { ...a, adjacent: ["E"] } : a));
  expect(tacticalMap(connected, tile.id, []).wall).toBeUndefined();
  expect(tacticalMap(areas, "room_tile:ruins:03", []).wall).toBeUndefined();
});
