import path from "node:path";
import { DATA_ROOT, readDataJson, writeDataFiles } from "../shared/write-files";
import { loadIconDictionary } from "../shared/dictionary/load";
import { rawFileSchema } from "../shared/extract/raw";
import { buildCoveBossAbilities } from "./bosses/boss-abilities.build";
import { buildCoveBossCombatCards } from "./bosses/boss-combat-cards.build";
import { buildCoveCurios } from "./curios/curio.build";
import { buildCoveHigherMonsters, buildCoveLevelOneMonsters } from "./monsters/monsters.build";
import { buildCoveRooms } from "./rooms/room.build";
import {
  buildCoveDrownedCrewHigherContent,
  buildCoveDrownedCrewIContent,
} from "./bosses/drowned-crew/drowned-crew.build";
import { coveDrownedCrewContentSchema } from "./bosses/drowned-crew/drowned-crew";
import { coveDrownedCrewHigherContentSchema } from "./bosses/drowned-crew/drowned-crew-higher";
import { buildCoveLevelOneQuestCards } from "./quests/quest-cards.build";
import { buildCoveHigherQuestCards } from "./quests/higher-quests.build";
import { buildCoveStygianRooms } from "./rooms/stygian-rooms.build";
import {
  buildCoveShamblerHigherContent,
  buildCoveShamblerIContent,
} from "./bosses/shambler/shambler.build";
import { coveShamblerContentSchema } from "./bosses/shambler/shambler";
import { coveShamblerHigherContentSchema } from "./bosses/shambler/shambler-higher";
import { buildCoveSirenHigherContent, buildCoveSirenIContent } from "./bosses/siren/siren.build";
import { coveSirenContentSchema } from "./bosses/siren/siren";
import { coveSirenHigherContentSchema } from "./bosses/siren/siren-higher";
import { buildCoveRoomTiles } from "./tiles/room-tile.build";
import { buildCoveRoomTileGeometry } from "./tiles/room-tile-geometry.build";

export function loadNormalizedCoveCurios() {
  return buildCoveCurios(
    rawFileSchema.parse(readDataJson("extract/extension/cove/raw/curio.json")),
  );
}

export function writeNormalizedCoveCurios(
  outputDir = path.join(DATA_ROOT, "normalized/extension/cove"),
) {
  const built = loadNormalizedCoveCurios();
  writeDataFiles(outputDir, { "curio.json": built });
  return built;
}

const roomRaw = () => rawFileSchema.parse(readDataJson("extract/extension/cove/raw/room.json"));

export function loadNormalizedCoveRooms() {
  return buildCoveRooms(roomRaw());
}

export function writeNormalizedCoveRooms(
  outputDir = path.join(DATA_ROOT, "normalized/extension/cove"),
) {
  const rooms = loadNormalizedCoveRooms();
  writeDataFiles(outputDir, { "room.json": rooms });
  return rooms;
}

const tileRaw = () =>
  rawFileSchema.parse(readDataJson("extract/extension/cove/raw/dungeon_tile.json"));

export function loadNormalizedCoveRoomTiles() {
  return buildCoveRoomTiles(tileRaw(), loadNormalizedCoveRooms().cards);
}

export function writeNormalizedCoveRoomTiles(
  outputDir = path.join(DATA_ROOT, "normalized/extension/cove"),
) {
  const built = loadNormalizedCoveRoomTiles();
  writeDataFiles(outputDir, { "room_tile_catalog.json": built });
  return built;
}

export function loadNormalizedCoveRoomTileGeometry() {
  return buildCoveRoomTileGeometry();
}

export function writeNormalizedCoveRoomTileGeometry(
  outputDir = path.join(DATA_ROOT, "normalized/extension/cove"),
) {
  const built = loadNormalizedCoveRoomTileGeometry();
  writeDataFiles(outputDir, { "room_tile_geometry.json": built });
  return built;
}

export function loadNormalizedCoveLevelOneMonsters() {
  const source = "extract/extension/cove";
  return buildCoveLevelOneMonsters({
    mediumRaw: rawFileSchema.parse(readDataJson(`${source}/raw/monster_medium.json`)),
    largeRaw: rawFileSchema.parse(readDataJson(`${source}/raw/monster_large.json`)),
    mediumParsed: readDataJson(`${source}/parsed/monster_medium.json`),
    largeParsed: readDataJson(`${source}/parsed/monster_large.json`),
    dictionary: loadIconDictionary(),
  });
}

export function writeNormalizedCoveLevelOneMonsters(
  outputDir = path.join(DATA_ROOT, "normalized/extension/cove"),
) {
  const built = loadNormalizedCoveLevelOneMonsters();
  writeDataFiles(outputDir, {
    "monster_medium.json": built.monster_medium,
    "monster_large.json": built.monster_large,
  });
  return built;
}

export function loadNormalizedCoveHigherMonsters() {
  const source = "extract/extension/cove";
  return buildCoveHigherMonsters({
    mediumRaw: rawFileSchema.parse(readDataJson(`${source}/raw/monster_medium.json`)),
    largeRaw: rawFileSchema.parse(readDataJson(`${source}/raw/monster_large.json`)),
    mediumParsed: readDataJson(`${source}/parsed/monster_medium.json`),
    largeParsed: readDataJson(`${source}/parsed/monster_large.json`),
    dictionary: loadIconDictionary(),
  });
}

export function writeNormalizedCoveHigherMonsters(
  outputDir = path.join(DATA_ROOT, "normalized/extension/cove"),
) {
  const built = loadNormalizedCoveHigherMonsters();
  writeDataFiles(outputDir, {
    "monster_medium_higher.json": built.monster_medium,
    "monster_large_higher.json": built.monster_large,
  });
  return built;
}

export function loadNormalizedCoveStygianRooms() {
  const roomRaw = rawFileSchema.parse(readDataJson("extract/extension/cove/raw/room.json"));
  return buildCoveStygianRooms(
    rawFileSchema.parse(readDataJson("extract/extension/cove/raw/stygian_room.json")),
    buildCoveRooms(roomRaw),
  );
}

export function writeNormalizedCoveStygianRooms(
  outputDir = path.join(DATA_ROOT, "normalized/extension/cove"),
) {
  const built = loadNormalizedCoveStygianRooms();
  writeDataFiles(outputDir, { "stygian_rooms.json": built });
  return built;
}

export function loadNormalizedCoveLevelOneQuestCards() {
  return buildCoveLevelOneQuestCards(
    rawFileSchema.parse(readDataJson("extract/extension/cove/raw/quest.json")),
  );
}

export function writeNormalizedCoveLevelOneQuestCards(
  outputDir = path.join(DATA_ROOT, "normalized/extension/cove"),
) {
  const built = loadNormalizedCoveLevelOneQuestCards();
  writeDataFiles(outputDir, { "quest_cards.json": built });
  return built;
}

export function loadNormalizedCoveHigherQuestCards() {
  return buildCoveHigherQuestCards(
    rawFileSchema.parse(readDataJson("extract/extension/cove/raw/quest.json")),
  );
}

export function writeNormalizedCoveHigherQuestCards(
  outputDir = path.join(DATA_ROOT, "normalized/extension/cove"),
) {
  const built = loadNormalizedCoveHigherQuestCards();
  writeDataFiles(outputDir, { "higher_quests.json": built });
  return built;
}

const bossAbilityRaw = () =>
  rawFileSchema.parse(readDataJson("extract/extension/cove/raw/boss_ability.json"));

const monsterMediumRaw = () =>
  rawFileSchema.parse(readDataJson("extract/extension/cove/raw/monster_medium.json"));

const monsterLargeRaw = () =>
  rawFileSchema.parse(readDataJson("extract/extension/cove/raw/monster_large.json"));

export function loadNormalizedCoveBossAbilities() {
  return buildCoveBossAbilities(bossAbilityRaw());
}

export function loadNormalizedCoveBossCombatCards() {
  return buildCoveBossCombatCards(monsterMediumRaw(), monsterLargeRaw());
}

export function loadNormalizedCoveShamblerI() {
  return coveShamblerContentSchema.parse(buildCoveShamblerIContent());
}

export function loadNormalizedCoveShamblerHigher() {
  return coveShamblerHigherContentSchema.parse(buildCoveShamblerHigherContent());
}

export function loadNormalizedCoveSirenI() {
  return coveSirenContentSchema.parse(buildCoveSirenIContent());
}

export function loadNormalizedCoveSirenHigher() {
  return coveSirenHigherContentSchema.parse(buildCoveSirenHigherContent());
}

export function writeNormalizedCoveShamblerCombat(
  outputDir = path.join(DATA_ROOT, "normalized/extension/cove"),
) {
  const shambler_i = loadNormalizedCoveShamblerI();
  const shambler_higher = loadNormalizedCoveShamblerHigher();
  writeDataFiles(outputDir, {
    "shambler_i.json": shambler_i,
    "shambler_higher.json": shambler_higher,
  });
  return { shambler_i, shambler_higher };
}

export function writeNormalizedCoveSirenCombat(
  outputDir = path.join(DATA_ROOT, "normalized/extension/cove"),
) {
  const siren_i = loadNormalizedCoveSirenI();
  const siren_higher = loadNormalizedCoveSirenHigher();
  writeDataFiles(outputDir, {
    "siren_i.json": siren_i,
    "siren_higher.json": siren_higher,
  });
  return { siren_i, siren_higher };
}

export function loadNormalizedCoveDrownedCrewI() {
  return coveDrownedCrewContentSchema.parse(buildCoveDrownedCrewIContent());
}

export function loadNormalizedCoveDrownedCrewHigher() {
  return coveDrownedCrewHigherContentSchema.parse(buildCoveDrownedCrewHigherContent());
}

export function writeNormalizedCoveDrownedCrewCombat(
  outputDir = path.join(DATA_ROOT, "normalized/extension/cove"),
) {
  const drowned_crew_i = loadNormalizedCoveDrownedCrewI();
  const drowned_crew_higher = loadNormalizedCoveDrownedCrewHigher();
  writeDataFiles(outputDir, {
    "drowned_crew_i.json": drowned_crew_i,
    "drowned_crew_higher.json": drowned_crew_higher,
  });
  return { drowned_crew_i, drowned_crew_higher };
}

export function writeNormalizedCoveBossCatalog(
  outputDir = path.join(DATA_ROOT, "normalized/extension/cove"),
) {
  const boss_abilities = loadNormalizedCoveBossAbilities();
  const boss_combat_cards = loadNormalizedCoveBossCombatCards();
  const shambler = writeNormalizedCoveShamblerCombat(outputDir);
  const siren = writeNormalizedCoveSirenCombat(outputDir);
  const drownedCrew = writeNormalizedCoveDrownedCrewCombat(outputDir);
  writeDataFiles(outputDir, {
    "boss_abilities.json": boss_abilities,
    "boss_combat_cards.json": boss_combat_cards,
  });
  return { boss_abilities, boss_combat_cards, ...shambler, ...siren, ...drownedCrew };
}
