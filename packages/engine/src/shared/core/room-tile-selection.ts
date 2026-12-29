import catalog from "../../../../data/normalized/corebox/room_tile_geometry.json";
import { roomTileReader } from "../../../../data/src/core/tiles/room-tile-selection";

/** 使用生产目录；玩家命令不能注入板块或把usable=false改为true。 */
export const readRoomTile = roomTileReader(catalog);
