import hagI from "../../../normalized/extension/weald/hag_i.json";
import shriekerI from "../../../normalized/extension/weald/shrieker_i.json";
import pounderI from "../../../normalized/extension/weald/pounder_i.json";
import { wealdRoomTileGeometryFileSchema, type WealdRoomTileEntry } from "./room-tile-geometry";
import { weald01RoomTile } from "./weald-01-fungal-spores-room-tile.build";
import { weald02RoomTile } from "./weald-02-ambush-room-tile.build";
import { weald03RoomTile } from "./weald-03-thick-woods-room-tile.build";
import { weald04RoomTile } from "./weald-04-stash-room-tile.build";
import { weald05RoomTile } from "./weald-05-infected-oak-room-tile.build";
import { weald06RoomTile } from "./weald-06-chase-in-the-woods-room-tile.build";
import { weald07RoomTile } from "./weald-07-chasm-room-tile.build";
import { weald08RoomTile } from "./weald-08-fungal-overgrowth-room-tile.build";
import { weald09RoomTile } from "./weald-09-the-clearing-room-tile.build";
import { wealdHagTileSchema } from "./weald-10-hag-room-tile";
import { wealdShriekerTileSchema } from "./weald-11-shrieker-room-tile";
import { wealdPounderTileSchema } from "./weald-12-brigand-pounder-room-tile";

const APPROVED_TILES: readonly WealdRoomTileEntry[] = [
  weald01RoomTile,
  weald02RoomTile,
  weald03RoomTile,
  weald04RoomTile,
  weald05RoomTile,
  weald06RoomTile,
  weald07RoomTile,
  weald08RoomTile,
  weald09RoomTile,
  wealdHagTileSchema.parse(hagI.tile),
  wealdShriekerTileSchema.parse(shriekerI.tile),
  wealdPounderTileSchema.parse(pounderI.tile),
];

export function buildWealdRoomTiles() {
  return wealdRoomTileGeometryFileSchema.parse({
    schema: "ddbg-weald-room-tile-geometry-v0",
    category: "weald_room_tile_geometry",
    tiles: APPROVED_TILES,
  });
}

export function assertWealdRoomsPackIsolated() {
  for (const tile of APPROVED_TILES) {
    if (tile.location !== "weald" || !tile.roomId.startsWith("room:weald:"))
      throw new Error("Weald 板块地点命名空间漂移");
  }
}
