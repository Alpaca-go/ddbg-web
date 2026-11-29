import path from "node:path";
import { DATA_ROOT, writeDataFiles } from "../shared/write-files";
import { buildWarrensRoomTiles } from "./tiles/room-tile.build";

export function loadNormalizedWarrensRoomTiles() {
  return buildWarrensRoomTiles();
}

export function writeNormalizedWarrensRoomTiles(
  outputDir = path.join(DATA_ROOT, "normalized/extension/warrens"),
) {
  const built = loadNormalizedWarrensRoomTiles();
  writeDataFiles(outputDir, { "room_tile_geometry.json": built });
  return built;
}
