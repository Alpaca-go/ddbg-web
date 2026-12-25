import curios from "../../../../data/normalized/extension/warrens/curio.json";
import rooms from "../../../../data/normalized/extension/warrens/room.json";
import stygianRooms from "../../../../data/normalized/extension/warrens/stygian_rooms.json";
import roomTiles from "../../../../data/normalized/extension/warrens/room_tile_geometry.json";
import punchboard from "../../../../data/normalized/extension/warrens/punchboard.json";
import { warrensCurioFileSchema } from "../../../../data/src/shared/curios/curio";
import {
  warrensRoomFileSchema,
  type WarrensBossRoomCard,
  type WarrensNormalRoomCard,
} from "../../../../data/src/warrens/rooms/room";
import { warrensStygianRoomsSchema } from "../../../../data/src/warrens/rooms/stygian-rooms";
import { warrensRoomTileGeometryFileSchema } from "../../../../data/src/warrens/tiles/room-tile-geometry";
import { warrensPunchboardFileSchema } from "../../../../data/src/warrens/punchboard/punchboard";
import { locationCurioPool } from "../../../../data/src/shared/curios/curio-pool";
import type { ContentPackId } from "../../../../data/src/shared/content-packs";
import { warrensQuestDefinitions } from "../../../../data/src/warrens/quests/quest-definitions";
import type { CoreQuestSources } from "../../shared/dungeon/dungeon-quest-entry";
import {
  buildWarrensLevelOneCombatCatalog,
  approvedWarrensCombatCard,
  withWarrensMonsterSources,
} from "../monsters/monster-sources";
import {
  createWarrensMonsterPoolState,
  readWarrensLocalMonsterPoolThrough,
} from "../monsters/monster-pool";

export function rebuildWarrensQuestDecks(
  selected: CoreQuestSources,
  level: number,
  packs?: readonly ContentPackId[],
  localMonsters?: true,
) {
  const local = selected.warrens;
  if (
    (level !== 1 && level !== 2 && level !== 3) ||
    !packs?.includes("warrens") ||
    !local?.curios ||
    (level > 1 && !localMonsters)
  )
    throw new Error("Warrens 地点来源需要已选内容包、已核准任务等级与完整目录");
  const commonIds = new Set(
    selected.monsters
      .filter((card) => card.location === "common" && card.level <= level)
      .map((card) => card.combatCardId),
  );
  const common = selected.catalog.monsters.filter((card) => commonIds.has(card.id));
  if (
    common.length !== commonIds.size ||
    new Set(common.map((card) => card.id)).size !== commonIds.size
  )
    throw new Error("Warrens 通用战斗来源缺失或重复");
  const pool = createWarrensMonsterPoolState({
    contentPacks: packs,
    core: selected.monsters,
    level,
  });
  const higherPool = readWarrensLocalMonsterPoolThrough(pool.warrensSourceVersion);
  const localCatalog = higherPool
    ? [...new Set(higherPool.cards.map(({ cardId }) => cardId))].map(approvedWarrensCombatCard)
    : localMonsters
      ? buildWarrensLevelOneCombatCatalog()
      : [];
  const localIds = new Set(localCatalog.map((card) => card.id));
  return {
    catalog: {
      ...selected.catalog,
      monsters: localMonsters
        ? [...selected.catalog.monsters.filter((card) => !localIds.has(card.id)), ...localCatalog]
        : common,
    },
    curios: locationCurioPool(selected.curios, { location: "warrens", cards: local.curios }),
    monsterPool:
      level === 1 && localMonsters ? { ...pool, warrensSourceVersion: "mixed-v1" as const } : pool,
  };
}

/** 已发布内容来源。各目录仍由对应的出征准入规则决定是否进入牌堆。 */
export function withWarrensQuestSources(sources: CoreQuestSources): CoreQuestSources {
  const allRooms = warrensRoomFileSchema.parse(rooms).cards;
  const ordinaryRooms = allRooms.filter((room): room is WarrensNormalRoomCard => !room.boss);
  const bossRoomSources = allRooms.filter((room): room is WarrensBossRoomCard => room.boss);
  const stygianRoomCards = warrensStygianRoomsSchema.parse(stygianRooms).cards;
  const tiles = warrensRoomTileGeometryFileSchema.parse(roomTiles).tiles;
  const roomById = new Map(allRooms.map((room) => [room.id, room]));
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
