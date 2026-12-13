import {
  coveRoomTileGeometryFileSchema,
  type CoveRoomTileGeometry,
} from "../../../../data/src/cove/tiles/room-tile-geometry";
import tiles from "../../../../data/normalized/extension/cove/room_tile_geometry.json";

const tileFile = coveRoomTileGeometryFileSchema.parse(tiles);

export const COVE_ALL_ROOM_TILES: readonly CoveRoomTileGeometry[] = tileFile.tiles;
export const COVE_ROOM_TILE_GEOMETRIES: readonly CoveRoomTileGeometry[] = COVE_ALL_ROOM_TILES;

/** 普通房 01–09 板块。 */
export const COVE_APPROVED_ROOM_TILES: readonly CoveRoomTileGeometry[] = COVE_ALL_ROOM_TILES.filter(
  (t) => t.number >= 1 && t.number <= 9,
);

/** 生产数据里 geometryVerified=true 的板块（当前 01–12，含祭坛 11）。 */
export const COVE_GEOMETRY_VERIFIED_TILES: readonly CoveRoomTileGeometry[] =
  COVE_ALL_ROOM_TILES.filter((t) => t.geometryVerified === true);

export function findCoveRoomTile(
  roomId: string,
  tileId?: string,
): CoveRoomTileGeometry | undefined {
  return COVE_ALL_ROOM_TILES.find((t) => (tileId ? t.id === tileId : t.roomId === roomId));
}

export function findCoveRoomTileGeometry(tileId: string): CoveRoomTileGeometry | undefined {
  return COVE_ALL_ROOM_TILES.find((t) => t.id === tileId);
}
