import path from "node:path";
import { DATA_ROOT, readDataJson, writeDataFiles } from "../shared/write-files";
import { rawFileSchema } from "../shared/extract/raw";
import { buildWarrensCurios } from "./curios/curio.build";
import { buildWarrensRooms } from "./rooms/room.build";
import { buildWarrensRoomTiles } from "./tiles/room-tile-geometry.build";
import { loadIconDictionary } from "../shared/dictionary/load";
import { buildWarrensNormalMonsters } from "./monsters/monsters.build";
import { buildWarrensLevelOneQuestCards } from "./quests/quest-cards.build";
import { buildWarrensHigherQuests } from "./quests/higher-quests.build";
import { buildWarrensPunchboard } from "./punchboard/punchboard.build";
import { buildWarrensBossRooms } from "./rooms/boss-rooms.build";
import { buildWarrensStygianRooms } from "./rooms/stygian-rooms.build";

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

export function loadNormalizedWarrensHigherQuests() {
  return buildWarrensHigherQuests(
    rawFileSchema.parse(readDataJson("extract/extension/warrens/raw/quest.json")),
  );
}

export function writeNormalizedWarrensHigherQuests(
  outputDir = path.join(DATA_ROOT, "normalized/extension/warrens"),
) {
  const built = loadNormalizedWarrensHigherQuests();
  writeDataFiles(outputDir, { "higher_quests.json": built });
  return built;
}

export function loadNormalizedWarrensLevelOneQuestCards() {
  return buildWarrensLevelOneQuestCards(
    rawFileSchema.parse(readDataJson("extract/extension/warrens/raw/quest.json")),
  );
}

export function writeNormalizedWarrensLevelOneQuestCards(
  outputDir = path.join(DATA_ROOT, "normalized/extension/warrens"),
) {
  const built = loadNormalizedWarrensLevelOneQuestCards();
  writeDataFiles(outputDir, { "quest_cards.json": built });
  return built;
}

export function loadNormalizedWarrensPunchboard() {
  return buildWarrensPunchboard(
    rawFileSchema.parse(readDataJson("extract/extension/warrens/raw/punchboard.json")),
  );
}

export function writeNormalizedWarrensPunchboard(
  outputDir = path.join(DATA_ROOT, "normalized/extension/warrens"),
) {
  const built = loadNormalizedWarrensPunchboard();
  writeDataFiles(outputDir, { "punchboard.json": built });
  return built;
}

export function loadNormalizedWarrensBossRooms() {
  return buildWarrensBossRooms(
    rawFileSchema.parse(readDataJson("extract/extension/warrens/raw/room.json")),
  );
}

export function writeNormalizedWarrensBossRooms(
  outputDir = path.join(DATA_ROOT, "normalized/extension/warrens"),
) {
  const built = loadNormalizedWarrensBossRooms();
  writeDataFiles(outputDir, { "boss_rooms.json": built });
  return built;
}

export function loadNormalizedWarrensStygianRooms() {
  return buildWarrensStygianRooms(
    rawFileSchema.parse(readDataJson("extract/extension/warrens/raw/stygian_room.json")),
  );
}

export function writeNormalizedWarrensStygianRooms(
  outputDir = path.join(DATA_ROOT, "normalized/extension/warrens"),
) {
  const built = loadNormalizedWarrensStygianRooms();
  writeDataFiles(outputDir, { "stygian_rooms.json": built });
  return built;
}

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
