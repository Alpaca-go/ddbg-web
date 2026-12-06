import { rawFileSchema } from "../../shared/extract/raw";
import { readDataJson } from "../../shared/write-files";
import { buildCoveRoomTiles } from "./room-tile.build";
import { buildCoveRooms } from "../rooms/room.build";
import { coveRoomTileGeometryFileSchema } from "./room-tile-geometry";
import { mergeCoveTileGeometry, type TileGeometryLayer } from "./room-tile-geometry-helpers.build";
import { cove01RoomTileLayer } from "./cove-01-eldritch-augmentation-room-tile.build";
import { cove02RoomTileLayer } from "./cove-02-flooded-room-room-tile.build";
import { cove03RoomTileLayer } from "./cove-03-the-hoarders-room-tile.build";
import { cove04RoomTileLayer } from "./cove-04-buried-treasures-room-tile.build";
import { cove05RoomTileLayer } from "./cove-05-twin-idols-room-tile.build";
import { cove06RoomTileLayer } from "./cove-06-lairs-in-tunnels-room-tile.build";
import { cove07RoomTileLayer } from "./cove-07-shipwreck-room-tile.build";
import { cove08RoomTileLayer } from "./cove-08-sea-rites-room-tile.build";
import { cove09RoomTileLayer } from "./cove-09-temple-of-the-deep-one-room-tile.build";
import { cove10RoomTileLayer } from "./cove-10-siren-room-tile.build";
import { cove11RoomTileLayer } from "./cove-11-shambler-room-tile.build";
import { cove12RoomTileLayer } from "./cove-12-drowned-crew-room-tile.build";

/** Cove 1–12 号板块逐面逻辑几何（见 docs/reviews/cove-tile-geometry-proposal-2026-11-29-v3.md）。 */
const GEOMETRY_BY_NUMBER: Readonly<Record<number, TileGeometryLayer>> = {
  1: cove01RoomTileLayer,
  2: cove02RoomTileLayer,
  3: cove03RoomTileLayer,
  4: cove04RoomTileLayer,
  5: cove05RoomTileLayer,
  6: cove06RoomTileLayer,
  7: cove07RoomTileLayer,
  8: cove08RoomTileLayer,
  9: cove09RoomTileLayer,
  10: cove10RoomTileLayer,
  11: cove11RoomTileLayer,
  12: cove12RoomTileLayer,
};

export function buildCoveRoomTileGeometry() {
  const rooms = buildCoveRooms(
    rawFileSchema.parse(readDataJson("extract/extension/cove/raw/room.json")),
  ).cards;
  const catalog = buildCoveRoomTiles(
    rawFileSchema.parse(readDataJson("extract/extension/cove/raw/dungeon_tile.json")),
    rooms,
  );
  const tiles = catalog.tiles.map((entry) => {
    const layer = GEOMETRY_BY_NUMBER[entry.number];
    if (!layer) throw new Error(`缺少 Cove ${entry.number} 号板块几何层`);
    return mergeCoveTileGeometry(entry, layer);
  });
  return coveRoomTileGeometryFileSchema.parse({
    schema: "ddbg-cove-room-tile-geometry-v0",
    category: "cove_room_tile_geometry",
    tiles,
  });
}
