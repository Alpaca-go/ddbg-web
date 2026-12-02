import type { MonsterLargeFile, MonsterMediumFile } from "../../shared/extract/parsed";
import type { RawFile } from "../../shared/extract/raw";
import type { IconLookup } from "../../shared/icons";
import { buildMonsterLarge, buildMonsterMedium } from "../../shared/monsters/monsters.build";
import { verifyPyrePrint } from "../bosses/fanatic/pyre.build";
import { attachVerifiedCollectedLife } from "../bosses/collector/collected-life.build";
import { attachCoreMonsterAttacks } from "./core-monster-attacks.build";
import { attachCoreOrdinaryMonsterHeader } from "./core-ordinary-monster-headers.build";
import { MONSTER_RESISTANCES } from "./monster-resistances-data";
import { attachVerifiedLargeMonsterFields } from "./verified-large-monster-fields.build";
import { attachVerifiedMonsterProtection } from "./verified-monster-protection.build";
import { attachVerifiedMonsterSpeeds } from "./verified-monster-speeds.build";
import { attachVerifiedMonsterStances } from "./verified-monster-stances.build";

export function buildCoreMonsters(
  input: {
    monsterMedium: MonsterMediumFile;
    monsterMediumRaw: RawFile;
    monsterLarge: MonsterLargeFile;
    monsterLargeRaw: RawFile;
  },
  lookup: IconLookup,
) {
  const sourceRoot = "extract/corebox";
  const medium = buildMonsterMedium(input.monsterMedium, input.monsterMediumRaw, lookup, {
    sourceRoot,
    mapCombatCard: (card, printed) =>
      attachCoreMonsterAttacks(attachCoreOrdinaryMonsterHeader(card, printed), printed),
    mapCatalog: (cards) =>
      attachVerifiedMonsterProtection(
        attachVerifiedMonsterSpeeds(
          attachVerifiedMonsterStances(attachVerifiedCollectedLife(cards)),
        ),
      ),
    resistances: MONSTER_RESISTANCES,
  });
  const large = buildMonsterLarge(input.monsterLarge, input.monsterLargeRaw, lookup, {
    sourceRoot,
    mapCombatCard: (card, printed) =>
      verifyPyrePrint(
        attachCoreMonsterAttacks(attachCoreOrdinaryMonsterHeader(card, printed), printed),
        printed,
        lookup,
      ),
    mapCatalog: (cards) =>
      attachVerifiedMonsterProtection(attachVerifiedLargeMonsterFields(cards), true),
    resistances: MONSTER_RESISTANCES,
  });
  return { medium, large };
}
