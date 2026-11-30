import path from "node:path";
import { DATA_ROOT, readDataJson, writeDataFiles } from "../shared/write-files";
import { rawFileSchema } from "../shared/extract/raw";
import { buildCoveBossAbilities } from "./bosses/cove-boss-abilities.build";
import { buildCoveBossCombatCards } from "./bosses/cove-boss-combat-cards.build";
import { buildCoveCurios } from "./curios/curio.build";
import { buildCoveRooms } from "./rooms/room.build";
import { coveShamblerContentSchema } from "./bosses/shambler/shambler";
import { coveShamblerHigherContentSchema } from "./bosses/shambler/shambler-higher";
import {
  buildCoveShamblerHigherContent,
  buildCoveShamblerIContent,
} from "./bosses/shambler/shambler.build";
import { coveSirenContentSchema, coveSirenHigherContentSchema } from "./bosses/siren/siren";
import { buildCoveSirenHigherContent, buildCoveSirenIContent } from "./bosses/siren/siren.build";
import { coveDrownedCrewContentSchema } from "./bosses/drowned-crew/drowned-crew";
import { coveDrownedCrewHigherContentSchema } from "./bosses/drowned-crew/drowned-crew-higher";
import {
  buildCoveDrownedCrewHigherContent,
  buildCoveDrownedCrewIContent,
} from "./bosses/drowned-crew/drowned-crew.build";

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
