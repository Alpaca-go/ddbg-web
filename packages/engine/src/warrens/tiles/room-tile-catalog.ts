import {
  warrensRoomTileGeometryFileSchema,
  type WarrensRoomTile,
} from "../../../../data/src/warrens/tiles/room-tile-geometry";
import roomTiles from "../../../../data/normalized/extension/warrens/room_tile_geometry.json";

const file = warrensRoomTileGeometryFileSchema.parse(roomTiles);

export const WARRENS_ALL_ROOM_TILES: readonly WarrensRoomTile[] = file.tiles;

/** 普通房 01–09 板块；Boss 10–12 不进入出征选板。 */
export const WARRENS_APPROVED_ROOM_TILES: readonly WarrensRoomTile[] = file.tiles.filter(
  (tile) => tile.number >= 1 && tile.number <= 9,
);

export function findWarrensRoomTile(roomId: string, tileId?: string): WarrensRoomTile | undefined {
  return WARRENS_ALL_ROOM_TILES.find((t) => (tileId ? t.id === tileId : t.roomId === roomId));
}
