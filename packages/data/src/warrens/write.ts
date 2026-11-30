import path from "node:path";
import { DATA_ROOT, readDataJson, writeDataFiles } from "../shared/write-files";
import { rawFileSchema } from "../shared/extract/raw";
import { buildWarrensCurios } from "./curios/curio.build";
import { buildWarrensRooms } from "./rooms/room.build";
import { buildWarrensRoomTiles } from "./tiles/room-tile.build";
import { loadIconDictionary } from "../shared/dictionary/load";
import { buildWarrensNormalMonsters } from "./monsters/monsters.build";

export function loadNormalizedWarrensCurios() {
  return buildWarrensCurios(
    rawFileSchema.parse(readDataJson("extract/extension/warrens/raw/curio.json")),
  );
}

export function writeNormalizedWarrensCurios(
  outputDir = path.join(DATA_ROOT, "normalized/extension/warrens"),
) {
  const built = loadNormalizedWarrensCurios();
  writeDataFiles(outputDir, { "curio.json": built });
  return built;
}

export function loadNormalizedWarrensRooms() {
  return buildWarrensRooms(
    rawFileSchema.parse(readDataJson("extract/extension/warrens/raw/room.json")),
  );
}

export function loadNormalizedWarrensRoomTiles() {
  return buildWarrensRoomTiles(
    rawFileSchema.parse(readDataJson("extract/extension/warrens/raw/dungeon_tile.json")),
  );
}

export function writeNormalizedWarrensRooms(
  outputDir = path.join(DATA_ROOT, "normalized/extension/warrens"),
) {
  const rooms = loadNormalizedWarrensRooms();
  const tiles = loadNormalizedWarrensRoomTiles();
  writeDataFiles(outputDir, { "room.json": rooms, "room_tile_geometry.json": tiles });
  return { rooms, tiles };
}

const SOURCE = "extract/extension/warrens";

export function loadNormalizedWarrensNormalMonsters() {
  return buildWarrensNormalMonsters({
    mediumRaw: rawFileSchema.parse(readDataJson(`${SOURCE}/raw/monster_medium.json`)),
    largeRaw: rawFileSchema.parse(readDataJson(`${SOURCE}/raw/monster_large.json`)),
    mediumParsed: readDataJson(`${SOURCE}/parsed/monster_medium.json`),
    largeParsed: readDataJson(`${SOURCE}/parsed/monster_large.json`),
    dictionary: loadIconDictionary(),
  });
}

export function writeNormalizedWarrensNormalMonsters(
  outputDir = path.join(DATA_ROOT, "normalized/extension/warrens"),
) {
  const built = loadNormalizedWarrensNormalMonsters();
  writeDataFiles(outputDir, {
    "monster_medium.json": built.monster_medium,
    "monster_large.json": built.monster_large,
  });
  return built;
}
