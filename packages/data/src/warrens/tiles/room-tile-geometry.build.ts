import { warrensRoomTileGeometryFileSchema, type WarrensRoomTile } from "./room-tile-geometry";
import { warrens01RoomTile } from "./warrens-01-putrid-cellar-room-tile.build";
import { warrens02RoomTile } from "./warrens-02-the-sewage-room-tile.build";
import { warrens03RoomTile } from "./warrens-03-infected-storage-room-tile.build";
import { warrens04RoomTile } from "./warrens-04-experiment-deposit-room-tile.build";
import { warrens05RoomTile } from "./warrens-05-dumped-shinies-room-tile.build";
import { warrens06RoomTile } from "./warrens-06-rusted-armory-room-tile.build";
import { warrens07RoomTile } from "./warrens-07-swinery-room-tile.build";
import { warrens08RoomTile } from "./warrens-08-the-gutter-room-tile.build";
import { warrens09RoomTile } from "./warrens-09-foul-throne-room-tile.build";
import { warrens10RoomTile } from "./warrens-10-swine-prince-room-tile.build";
import { warrens11RoomTile } from "./warrens-11-flesh-room-tile.build";
import { warrens12RoomTile } from "./warrens-12-brigand-vvulf-room-tile.build";

const APPROVED_TILES: readonly WarrensRoomTile[] = [
  warrens01RoomTile,
  warrens02RoomTile,
  warrens03RoomTile,
  warrens04RoomTile,
  warrens05RoomTile,
  warrens06RoomTile,
  warrens07RoomTile,
  warrens08RoomTile,
  warrens09RoomTile,
  warrens10RoomTile,
  warrens11RoomTile,
  warrens12RoomTile,
];

export function buildWarrensRoomTiles() {
  return warrensRoomTileGeometryFileSchema.parse({
    schema: "ddbg-warrens-room-tile-geometry-v0",
    category: "warrens_room_tile_geometry",
    tiles: APPROVED_TILES,
  });
}

export function assertWarrensTilesPackIsolated() {
  for (const tile of APPROVED_TILES) {
    if (tile.location !== "warrens" || !tile.roomId.startsWith("room:warrens:"))
      throw new Error("Warrens 板块地点命名空间漂移");
  }
}
