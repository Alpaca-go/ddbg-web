import {
  createTrinketPool,
  loadCoveQuestSources,
  loadWealdQuestSources,
  withWarrensQuestSources,
} from "@ddbg/engine";
import type { CoreQuestSources } from "@ddbg/engine";
import { battleData } from "virtual:battle-data";
import { battleData as questBattleData } from "virtual:quest-battle-data";
import { battleData as previousQuestBattleData } from "virtual:quest-battle-data-v1";
import { battleData as sixHeroQuestBattleData } from "virtual:quest-battle-data-v2";
import { heroSkillIdForPage } from "../../../../packages/data/src/core/heroes/hero-registry";
import { isRevisedHigherDefence } from "../../../../packages/data/src/core/heroes/hero-higher-defence";
import { coreMonsterPool, coreRooms, coreTrinkets, curios } from "./dungeon-data";
import darkestPool from "../../../../packages/data/normalized/corebox/darkest_monster_pool.json";
import { darkestMonsterPoolFileSchema } from "../../../../packages/data/src/core/monsters/darkest-monster-pool";
const darkestIds = new Set(
  darkestMonsterPoolFileSchema.parse(darkestPool).cards.map((c) => c.combatCardId),
);

export const legacyTaskSources: CoreQuestSources = {
  catalog: {
    ...battleData,
    trinkets: createTrinketPool(coreTrinkets, 1),
  },
  resolveCards: battleData.resolveCards,
  curios,
  rooms: coreRooms,
  monsters: coreMonsterPool,
};

const { bossMonsters = [], ...currentBattleData } = questBattleData;
// 历史网页目录只缺这四张普通战斗面。保持旧目录顺序，完整快照仍须严格回放。
const omittedMonsterIds = new Set([
  "monster_medium:p016",
  "monster_medium:p056",
  "monster_medium:p059",
  "monster_large:p004",
]);
const preBossQuestBattleData = {
  ...currentBattleData,
  monsters: currentBattleData.monsters.filter((card) => !omittedMonsterIds.has(card.id)),
};

/** 加入 Boss 目录前的可信正式来源；只用于严格旧档验证。 */
export const preBossTaskSources: CoreQuestSources = {
  ...legacyTaskSources,
  catalog: {
    ...legacyTaskSources.catalog,
    ...preBossQuestBattleData,
    monsters: preBossQuestBattleData.monsters.filter((c) => !darkestIds.has(c.id)),
  },
};

/** 接入 Warrens 怪物前的网页目录，仅用于校验历史存档。 */
export const preWarrensTaskSources: CoreQuestSources = {
  cove: loadCoveQuestSources(),
  weald: loadWealdQuestSources(),
  ...legacyTaskSources,
  catalog: {
    ...preBossTaskSources.catalog,
    monsters: [...preBossQuestBattleData.monsters, ...bossMonsters],
  },
};

export const preLevelThreeMonsterTaskSources = withWarrensQuestSources(preWarrensTaskSources);

export const taskSources: CoreQuestSources = {
  ...preLevelThreeMonsterTaskSources,
  catalog: {
    ...preLevelThreeMonsterTaskSources.catalog,
    monsters: [
      ...preLevelThreeMonsterTaskSources.catalog.monsters,
      ...currentBattleData.monsters.filter((card) => omittedMonsterIds.has(card.id)),
    ],
  },
};

/** 之前的固定属性目录。只供旧档完整回放，绝不读取存档自带的属性作规则。 */
export const preHeroStatReviewTaskSources: CoreQuestSources = {
  ...preLevelThreeMonsterTaskSources,
  catalog: {
    ...preLevelThreeMonsterTaskSources.catalog,
    heroStats: preLevelThreeMonsterTaskSources.catalog.heroStats.map((stat) => {
      // 复核批次按已核准卡身份识别。
      const key = stat.rawId && stat.face ? `${stat.rawId}:${stat.face}` : undefined;
      if (!stat.rules?.higherConditionDefence || !key || !isRevisedHigherDefence(key)) return stat;
      const { higherConditionDefence: reviewed, ...rulesRest } = stat.rules ?? {};
      const old = { ...stat, rules: rulesRest };
      if (stat.id === "hero_stat:warrens:h14:p028:front")
        return {
          ...old,
          rules: {
            ...rulesRest,
            conditionDefence: {
              resistances: ["stun"],
              immunities: [],
              source: "print_front",
            },
          },
        };
      if (stat.id === "hero_stat:warrens:h15:p031:front")
        return {
          ...old,
          speed: 0,
          rules: {
            ...rulesRest,
            higherConditionDefence: {
              resistances: ["blight"],
              immunities: reviewed?.immunities ?? [],
              source: reviewed?.source ?? "print_front",
            },
          },
        };
      if (stat.name === "ANTIQUARIAN" || stat.name === "FLAGELLANT") return { ...old, speed: 0 };
      if (stat.id === "hero_stat:cove:h12:p025:front") return { ...old, speed: 1 };
      return old;
    }),
  },
};

const mammothCystCatalogId = "monster_large:p016" as const;
const shufflingHorrorCatalogId = "monster_large:p017" as const;
const templarsCatalogIds = ["monster_large:p014", "monster_large:p015"] as const;

/** 接通 Templars 正式目录前的固定来源。 */
export const preTemplarsTaskSources: CoreQuestSources = {
  ...preLevelThreeMonsterTaskSources,
  catalog: {
    ...preLevelThreeMonsterTaskSources.catalog,
    monsters: preLevelThreeMonsterTaskSources.catalog.monsters.filter(
      (c) => !(templarsCatalogIds as readonly string[]).includes(c.id),
    ),
  },
};

/** 接通 Shuffling Horror 正式目录前的固定来源。 */
export const preShufflingHorrorTaskSources: CoreQuestSources = {
  ...preTemplarsTaskSources,
  catalog: {
    ...preTemplarsTaskSources.catalog,
    monsters: preTemplarsTaskSources.catalog.monsters.filter(
      (c) => c.id !== shufflingHorrorCatalogId,
    ),
  },
};

/** 接通 Mammoth Cyst 正式目录前的固定来源。 */
export const preMammothCystTaskSources: CoreQuestSources = {
  ...preShufflingHorrorTaskSources,
  catalog: {
    ...preShufflingHorrorTaskSources.catalog,
    monsters: preShufflingHorrorTaskSources.catalog.monsters.filter(
      (c) => c.id !== mammothCystCatalogId,
    ),
  },
};

const finalBattleBossCatalogIds = [
  "monster_medium:p105",
  "monster_medium:p106",
  "monster_medium:p109",
  "monster_large:p018",
  "monster_large:p019",
  "monster_large:p020",
] as const;

/** 接通最终战形态正式 bossMonsters 目录前的固定来源。 */
export const preFinalBattleBossCatalogTaskSources: CoreQuestSources = {
  ...preMammothCystTaskSources,
  catalog: {
    ...preMammothCystTaskSources.catalog,
    monsters: preMammothCystTaskSources.catalog.monsters.filter(
      (c) => !(finalBattleBossCatalogIds as readonly string[]).includes(c.id),
    ),
  },
};

/** 接通 Fanatic I 正式目录前的固定来源。 */
export const preFanaticTaskSources: CoreQuestSources = {
  ...preTemplarsTaskSources,
  catalog: {
    ...preTemplarsTaskSources.catalog,
    monsters: preTemplarsTaskSources.catalog.monsters.filter((c) => c.id !== "monster_large:p008"),
  },
};

/** 接通 Collector I 正式目录前的固定来源。 */
export const preCollectorTaskSources: CoreQuestSources = {
  ...preFanaticTaskSources,
  catalog: {
    ...preFanaticTaskSources.catalog,
    monsters: preFanaticTaskSources.catalog.monsters.filter((c) => c.id !== "monster_medium:p092"),
  },
};

/** 接通Prophet I正式目录前的固定来源。 */
export const preProphetTaskSources: CoreQuestSources = {
  ...preCollectorTaskSources,
  catalog: {
    ...preCollectorTaskSources.catalog,
    monsters: preCollectorTaskSources.catalog.monsters.filter((c) => c.id !== "monster_large:p005"),
  },
};

/** 接通Necromancer I真实部署前的固定目录，用于严格验证既有存档。 */
export const preNecromancerTaskSources: CoreQuestSources = {
  ...preLevelThreeMonsterTaskSources,
  catalog: {
    ...preProphetTaskSources.catalog,
    monsters: preProphetTaskSources.catalog.monsters.filter((c) => c.id !== "monster_medium:p089"),
  },
};

export const preDarkestTaskSources: CoreQuestSources = {
  ...preLevelThreeMonsterTaskSources,
  catalog: {
    ...preLevelThreeMonsterTaskSources.catalog,
    monsters: preNecromancerTaskSources.catalog.monsters.filter((c) => !darkestIds.has(c.id)),
  },
};
/** #416's fixed 141-card higher catalog, for strict validation before upgrading catalog fields. */
const abominationHigherAdded = new Set(
  [218, 219, 221, 222, 224, 225, 227, 228, 230, 231].map((p) => heroSkillIdForPage(p)),
);
export const preAbominationTaskSources: CoreQuestSources = {
  ...preLevelThreeMonsterTaskSources,
  catalog: {
    ...preLevelThreeMonsterTaskSources.catalog,
    skills: preLevelThreeMonsterTaskSources.catalog.skills.filter(
      (c) => !abominationHigherAdded.has(c.id),
    ),
    monsters: preDarkestTaskSources.catalog.monsters,
  },
};

export const previousTaskSources: CoreQuestSources = {
  ...legacyTaskSources,
  catalog: { ...legacyTaskSources.catalog, ...previousQuestBattleData },
};

/** 六英雄正式目录（赏金猎人+瘟疫医生） 扩八英雄后作旧档迁移可信来源。 */
export const sixHeroTaskSources: CoreQuestSources = {
  ...legacyTaskSources,
  catalog: { ...legacyTaskSources.catalog, ...sixHeroQuestBattleData },
};
