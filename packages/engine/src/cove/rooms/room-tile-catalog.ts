import {
  coveRoomTileGeometryFileSchema,
  type CoveRoomTileGeometry,
} from "../../../../data/src/cove/tiles/room-tile-geometry";
import tiles from "../../../../data/normalized/extension/cove/room_tile_geometry.json";

const tileFile = coveRoomTileGeometryFileSchema.parse(tiles);

export const COVE_ROOM_TILE_GEOMETRIES: readonly CoveRoomTileGeometry[] = tileFile.tiles;

/** 生产数据里 geometryVerified=true 的 Cove 板块（见 v3 签字审阅稿）。 */
export const COVE_GEOMETRY_VERIFIED_TILES: readonly CoveRoomTileGeometry[] =
  COVE_ROOM_TILE_GEOMETRIES.filter((t) => t.geometryVerified === true);

export function findCoveRoomTileGeometry(tileId: string): CoveRoomTileGeometry | undefined {
  return COVE_ROOM_TILE_GEOMETRIES.find((t) => t.id === tileId);
}