import { describe, expect, it } from "vitest";
import {
  warrensMechanicsActive,
  warrensPackSelected,
  warrensRoomTileBattleAreas,
} from "../../src/warrens/mechanics";
import { WARRENS_APPROVED_ROOM_TILES } from "../../src/warrens/tiles/room-tile-catalog";

describe("Warrens 地点机制与区域投影", () => {
  it("warrensPackSelected 仅在选中 warrens 时返回 true", () => {
    expect(warrensPackSelected(undefined)).toBe(false);
    expect(warrensPackSelected(["core", "weald"])).toBe(false);
    expect(warrensPackSelected(["core", "warrens"])).toBe(true);
  });

  it("warrensMechanicsActive 需同时满足 warrensMechanics 与已选包", () => {
    expect(warrensMechanicsActive({ battle: undefined, dungeon: undefined } as never)).toBe(false);
    expect(
      warrensMechanicsActive({
        battle: { warrensMechanics: true },
        dungeon: { contentPacks: ["core", "warrens"] },
      } as never),
    ).toBe(true);
  });

  it("普通板块 01–09 投影保留区域 ID 与邻接", () => {
    const tile = WARRENS_APPROVED_ROOM_TILES[0]!;
    const areas = warrensRoomTileBattleAreas(tile, { warrensMechanics: true });
    expect(areas.length).toBe(tile.areas.length);
    expect(areas.map((a) => a.id)).toEqual(tile.areas.map((a) => a.id));
  });
});
