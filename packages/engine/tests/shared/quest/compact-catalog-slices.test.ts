import { expect, it } from "vitest";
import coreMedium from "../../../../data/normalized/corebox/monster_medium.json";
import coreLarge from "../../../../data/normalized/corebox/monster_large.json";
import corePool from "../../../../data/normalized/corebox/monster_pool.json";
import coreHeroStats from "../../../../data/normalized/corebox/hero_stat.json";
import commonLevel3 from "../../../../data/normalized/corebox/common_level3_monsters.json";
import pounderCompanions from "../../../../data/normalized/extension/weald/pounder_companions.json";
import {
  CORE_BRIGAND_ALL_CARD_IDS,
  CORE_BRIGAND_LEVEL_1_CARD_IDS,
} from "../../../src/weald/bosses/pounder/pounder-combat-runtime";
import { LEGACY_HERO_STAT_ALIASES } from "../../../src/shared/quest/legacy-card-ids";

it("轻量化切片（Brigands / Pounder 增援 / III 级通用怪 / 旧英雄属性别名）与核心盒完整目录逐条一致", () => {
  const allCoreMonsters = [...coreMedium.cards, ...coreLarge.cards];

  expect([...CORE_BRIGAND_LEVEL_1_CARD_IDS]).toEqual(
    allCoreMonsters.filter((c) => c.level === 1 && c.name.startsWith("Brigand ")).map((c) => c.id),
  );
  expect([...CORE_BRIGAND_ALL_CARD_IDS].sort()).toEqual(
    allCoreMonsters
      .filter((c) => c.name.startsWith("Brigand "))
      .map((c) => c.id)
      .sort(),
  );

  for (const card of pounderCompanions.cards) {
    expect(card).toEqual(allCoreMonsters.find((c) => c.id === card.id));
  }
  expect(pounderCompanions.cards.map((c) => c.id)).toEqual([
    "monster_medium:p027",
    "monster_large:p002",
    "monster_medium:p056",
  ]);

  const expectedL3CommonIds = corePool.cards
    .filter((c) => c.location === "common" && c.level === 3)
    .map((c) => c.combatCardId);
  expect(commonLevel3.cards.map((c) => c.id)).toEqual(expectedL3CommonIds);
  for (const card of commonLevel3.cards) {
    expect(card).toEqual(allCoreMonsters.find((c) => c.id === card.id));
  }

  expect(LEGACY_HERO_STAT_ALIASES).toEqual(
    coreHeroStats.cards.map((c) => [`${c.rawId}:${c.face}`, c.id]),
  );
});
