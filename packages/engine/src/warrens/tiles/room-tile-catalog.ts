import { warrensRoomTileGeometryFileSchema } from "../../../../data/src/warrens/tiles/room-tile-geometry";
import roomTiles from "../../../../data/normalized/extension/warrens/room_tile_geometry.json";

const file = warrensRoomTileGeometryFileSchema.parse(roomTiles);

/** 普通房 01–09 板块；Boss 10–12 不进入出征选板。 */
export const WARRENS_APPROVED_ROOM_TILES = file.tiles.filter(
  (tile) => tile.number >= 1 && tile.number <= 9,
);
