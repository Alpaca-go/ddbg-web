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
import { warrensRoomTileGeometryFileSchema } from "../../../../data/src/warrens/tiles/room-tile-geometry";
import { warrensPunchboardFileSchema } from "../../../../data/src/warrens/punchboard/punchboard";
import { warrensQuestDefinitions } from "../../../../data/src/warrens/quests/quest-definitions";
import type { CoreQuestSources } from "../../shared/dungeon/dungeon-quest-entry";
import { withWarrensMonsterSources } from "../monsters/monster-sources";

/** 已发布内容来源。各目录仍由对应的出征准入规则决定是否进入牌堆。 */
export function withWarrensQuestSources(sources: CoreQuestSources): CoreQuestSources {
  const ordinaryRooms = warrensRoomFileSchema.parse(rooms).cards;
  const bossRoomSources = warrensBossRoomFileSchema.parse(bossRooms).cards;
  const stygianRoomCards = warrensStygianRoomsSchema.parse(stygianRooms).cards;
  const tiles = warrensRoomTileGeometryFileSchema.parse(roomTiles).tiles;
  const roomById = new Map([...ordinaryRooms, ...bossRoomSources].map((room) => [room.id, room]));
  for (const tile of tiles) {
    const room = roomById.get(tile.roomId);
    if (room?.number !== tile.number || room.boss !== (tile.boss === true))
      throw new Error(`${tile.id} 的房间引用或 Boss 分类不一致：${tile.roomId}`);
  }
  for (const replacement of stygianRoomCards) {
    const room = roomById.get(replacement.replacesCardId);
    if (room?.number !== replacement.number || room.boss)
      throw new Error(`${replacement.id} 缺少同号普通房间：${replacement.replacesCardId}`);
  }
  for (const quest of warrensQuestDefinitions) {
    if ("setAsideRoomCardId" in quest && roomById.get(quest.setAsideRoomCardId)?.boss !== false)
      throw new Error(`${quest.id} 的旁置房间必须指向普通房：${quest.setAsideRoomCardId}`);
  }

  return withWarrensMonsterSources({
    ...sources,
    warrens: {
      curios: warrensCurioFileSchema.parse(curios).cards,
      rooms: ordinaryRooms,
      bossRoomSources,
      stygianRooms: stygianRoomCards,
      roomTiles: tiles,
      punchboard: warrensPunchboardFileSchema.parse(punchboard),
    },
  });
}
