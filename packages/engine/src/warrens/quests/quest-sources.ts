import curios from "../../../../data/normalized/extension/warrens/curio.json";
import rooms from "../../../../data/normalized/extension/warrens/room.json";
import bossRooms from "../../../../data/normalized/extension/warrens/boss_rooms.json";
import stygianRooms from "../../../../data/normalized/extension/warrens/stygian_rooms.json";
import roomTiles from "../../../../data/normalized/extension/warrens/room_tile_geometry.json";
import punchboard from "../../../../data/normalized/extension/warrens/punchboard.json";
import { warrensCurioFileSchema } from "../../../../data/src/shared/curios/curio";
import {
  warrensRoomFileSchema,
  warrensBossRoomFileSchema,
} from "../../../../data/src/warrens/rooms/room";
import { warrensStygianRoomsSchema } from "../../../../data/src/warrens/rooms/stygian-rooms";
import { warrensRoomTileGeometryFileSchema } from "../../../../data/src/warrens/tiles/room-tile";
import { warrensPunchboardFileSchema } from "../../../../data/src/warrens/punchboard/punchboard";
import type { CoreQuestSources } from "../../shared/dungeon/dungeon-quest-entry";
import { withWarrensMonsterSources } from "../monsters/warrens-monster-sources";

/** 已发布内容来源。各目录仍由对应的出征准入规则决定是否进入牌堆。 */
export function withWarrensQuestSources(sources: CoreQuestSources): CoreQuestSources {
  return withWarrensMonsterSources({
    ...sources,
    warrens: {
      curios: warrensCurioFileSchema.parse(curios).cards,
      rooms: warrensRoomFileSchema.parse(rooms).cards,
      bossRoomSources: warrensBossRoomFileSchema.parse(bossRooms).cards,
      stygianRooms: warrensStygianRoomsSchema.parse(stygianRooms).cards,
      roomTiles: warrensRoomTileGeometryFileSchema.parse(roomTiles).tiles,
      punchboard: warrensPunchboardFileSchema.parse(punchboard),
    },
  });
}
