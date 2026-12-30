import type { GameState } from "@ddbg/engine";
import roomTileGeometry from "../../../../packages/data/normalized/corebox/room_tile_geometry.json";
import wealdRoomTileGeometry from "../../../../packages/data/normalized/extension/weald/room_tile_geometry.json";
import coveRoomTileGeometry from "../../../../packages/data/normalized/extension/cove/room_tile_geometry.json";
import warrensRoomTileGeometry from "../../../../packages/data/normalized/extension/warrens/room_tile_geometry.json";

/** Matches battle-data-plugin sandbox (Ritual Chamber / room_tile:ruins:01). */
const SANDBOX_DEFAULT_TILE_ID = "room_tile:ruins:01";
const SANDBOX_DEFAULT_TILE_NAME = "Ritual Chamber";

const tiles = [
  ...roomTileGeometry.tiles,
  ...wealdRoomTileGeometry.tiles,
  ...coveRoomTileGeometry.tiles,
  ...warrensRoomTileGeometry.tiles,
];
const tilesByName = new Map(tiles.map((t) => [t.name, t.id]));

/** 只读已翻开的板块，部署命令仍由引擎生成。 */
export function roomLayoutPreview(id: string | undefined) {
  const tile = tiles.find((t) => t.id === id);
  if (!tile) return;
  const regions =
    "specialRegions" in tile
      ? tile.specialRegions
      : "printedSpecialAreas" in tile
        ? tile.printedSpecialAreas
        : undefined;
  return {
    location: tile.location,
    starts: [...new Set(Object.values(tile.deployment.heroes))],
    count: tile.areas.length,
    special: [...new Set(regions?.map((r) => r.areaId))],
  };
}

/** Dungeon battles use active roomCards.tileId; sandboxes fall back to room / tile name. */
export function resolveBattleRoomTileId(
  game: GameState,
  roomName: string | undefined,
): string | undefined {
  // 最终战切换形态时，探索中的房间卡仍可能指向上一张板块。
  if (game.dungeon?.finalFormSequence?.status === "fighting" && roomName === "Ancestor Room")
    return tilesByName.get(roomName);
  const fromDungeon = game.dungeon?.roomCards?.active?.tileId;
  if (fromDungeon) return fromDungeon;
  const label = roomName?.trim();
  if (label && tilesByName.has(label)) return tilesByName.get(label);
  if (label === SANDBOX_DEFAULT_TILE_NAME) return SANDBOX_DEFAULT_TILE_ID;
  return undefined;
}
