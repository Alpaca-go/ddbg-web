import {
  normalizeContentPacks,
  type ContentPackId,
} from "../../../../data/src/shared/content-packs";
import {
  monsterPoolCatalogSchema,
  ruinsMonsterPoolThrough,
  type MonsterPoolCard,
} from "../../../../data/src/core/monsters/monster-pool";
import { buildWealdHigherMonsterCatalog } from "./higher-monster-catalog";
import { wealdHigherMonsterInstancesSchema } from "../../../../data/src/weald/monsters/monster-pool";
import type { DungeonState } from "../../shared/dungeon/dungeon";

const WEALD_LEVEL_ONE_LOCAL_INSTANCES = Array.from({ length: 14 }, (_, i) => {
  const page = i + 1;
  const large = page === 4 || page === 5;
  const start = page <= 3 ? 1 : page <= 5 ? 1 : page <= 8 ? 6 : page <= 11 ? 9 : 12;
  return {
    instanceId: `monster-deck:weald:p${String(page).padStart(3, "0")}`,
    cardId: `monster_${large ? "large" : "medium"}:weald:p${String(start).padStart(3, "0")}`,
    edge: page >= 12 ? ("back" as const) : ("front" as const),
    stanceSlots: large ? (2 as const) : (1 as const),
    verified: true as const,
  };
});

/** 仅返回指定等级的 Weald 当地实体清单（供升幕计划计算新增实例）。 */
export function wealdLocalMonsterInstancesForLevel(level: 1 | 2 | 3) {
  if (level === 1) return WEALD_LEVEL_ONE_LOCAL_INSTANCES;
  const combat = buildWealdHigherMonsterCatalog(level);
  const entities =
    level === 2
      ? [
          { page: 15, id: "monster_medium:weald:p015" },
          { page: 16, id: "monster_medium:weald:p015" },
          { page: 17, id: "monster_large:weald:p003" },
        ]
      : [
          { page: 18, id: "monster_medium:weald:p018" },
          { page: 19, id: "monster_medium:weald:p018" },
        ];
  return entities.map(({ page, id }) => {
    const card = combat.find((entry) => entry.id === id);
    if (!card) throw new Error("高等级 Weald 实体缺少战斗卡");
    return {
      instanceId: `monster-deck:weald:p${String(page).padStart(3, "0")}`,
      cardId: id,
      edge: id === "monster_large:weald:p003" ? ("front" as const) : ("back" as const),
      stanceSlots: id === "monster_large:weald:p003" ? (2 as const) : (1 as const),
      verified: true as const,
    };
  });
}

/** 累计 1..level 的 Weald 当地实体清单。 */
export function wealdLocalMonsterInstancesThrough(level: 2 | 3) {
  return ([1, 2, 3] as const)
    .filter((entry) => entry <= level)
    .flatMap((entry) => wealdLocalMonsterInstancesForLevel(entry));
}

/** 仅返回指定等级新增的通用 + Weald 当地怪物实例（供升幕计划展示）。 */
export function buildWealdHigherLevelAddedMonsters(input: {
  contentPacks: readonly ContentPackId[];
  core: readonly MonsterPoolCard[];
  level: 2 | 3;
}) {
  if (!normalizeContentPacks(input.contentPacks).includes("weald"))
    throw new Error("Weald 内容包未启用");
  const core = monsterPoolCatalogSchema.parse(input.core);
  const commonIds = new Set(
    core
      .filter((card) => card.location === "common" && card.level === input.level)
      .map((card) => card.combatCardId),
  );
  const common = ruinsMonsterPoolThrough(core, input.level).filter(
    (card) =>
      commonIds.has(card.cardId) &&
      !ruinsMonsterPoolThrough(core, input.level - 1).some(
        (prev) => prev.instanceId === card.instanceId,
      ),
  );
  return [...common, ...wealdLocalMonsterInstancesForLevel(input.level)];
}

/** W3：当地 + 通用 1..level 累积组池。 */
export function buildWealdHigherMonsterPool(input: {
  contentPacks: readonly ContentPackId[];
  core: readonly MonsterPoolCard[];
  level: 2 | 3;
}) {
  if (!normalizeContentPacks(input.contentPacks).includes("weald"))
    throw new Error("Weald 内容包未启用");
  const core = monsterPoolCatalogSchema.parse(input.core);
  const commonIds = new Set(
    core
      .filter((card) => card.location === "common" && card.level <= input.level)
      .map((card) => card.combatCardId),
  );
  const common = ruinsMonsterPoolThrough(core, input.level).filter((card) =>
    commonIds.has(card.cardId),
  );
  const local = wealdLocalMonsterInstancesThrough(input.level);
  return [...common, ...local];
}

/** 显式版本保留当前等级当地实体清单，运行时牌堆按 1..level 累积。 */
export function createWealdHigherMonsterPoolState(
  input: Parameters<typeof buildWealdHigherMonsterPool>[0],
) {
  if (!normalizeContentPacks(input.contentPacks).includes("weald"))
    throw new Error("Weald 内容包未启用");
  const core = monsterPoolCatalogSchema.parse(input.core);
  const levelLocal = wealdLocalMonsterInstancesForLevel(input.level);
  return {
    cards: core,
    location: "weald" as const,
    wealdSourceVersion: "higher-v1" as const,
    wealdMonsterLevel: input.level,
    wealdInstances: wealdHigherMonsterInstancesSchema(input.level).parse(levelLocal),
    remaining: null,
    discarded: [],
    active: null,
  } satisfies NonNullable<DungeonState["monsterPool"]>;
}
