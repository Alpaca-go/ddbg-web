import {
  wealdRoomTileGeometryFileSchema,
  type WealdRoomTile,
  type WealdRoomTileEntry,
} from "../../../../data/src/weald/tiles/room-tile-geometry";
import tiles from "../../../../data/normalized/extension/weald/room_tile_geometry.json";

const tileFile = wealdRoomTileGeometryFileSchema.parse(tiles);

/** 全部十二张 Weald 板块（1–9 普通房 + 10–12 Boss 房）。 */
export const WEALD_ALL_ROOM_TILES: readonly WealdRoomTileEntry[] = tileFile.tiles;

/** 普通房选板池仅暴露 1–9 号普通板块，Boss 板块走专属部署入口。 */
export const WEALD_APPROVED_ROOM_TILES: readonly WealdRoomTile[] = tileFile.tiles.filter(
  (t): t is WealdRoomTile => t.number <= 9,
);

/** 内容包未启用或出征未开放时不注入战役；此处仅提供核准目录读取。 */
export function findWealdRoomTile(roomId: string, tileId?: string): WealdRoomTile | undefined {
  const matches = WEALD_APPROVED_ROOM_TILES.filter((t) => t.roomId === roomId);
  if (matches.length !== 1) return undefined;
  const tile = matches[0]!;
  if (tileId !== undefined && tile.id !== tileId) return undefined;
  return tile;
}
