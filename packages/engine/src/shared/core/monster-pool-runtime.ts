import { ruinsMonsterPoolThrough } from "../../../../data/src/core/monsters/monster-pool";
import {
  WARRENS_LEVEL_ONE_MONSTER_INSTANCES,
  WARRENS_LEVEL_TWO_MONSTER_INSTANCES,
  warrensCommonMonsterInstances,
} from "../../warrens/monsters/monster-pool";
import {
  monsterPoolCatalogSchema,
  ruinsMonsterPool,
  type MonsterPoolCard,
} from "../../../../data/src/core/monsters/monster-pool";
import {
  wealdLevelOneMonsterInstancesSchema,
  wealdHigherMonsterInstancesSchema,
  type WealdLevelOneMonsterInstance,
} from "../../../../data/src/weald/monsters/monster-pool";
import {
  coveHigherMonsterInstancesSchema,
  coveLevelOneMonsterInstancesSchema,
} from "../../../../data/src/cove/monsters/monster-pool";

/** 整场任务抽怪范围；未设时 Weald 仍为 W3 通用+当地混池。 */
export type MonsterDrawScope = "wealdLocalOnly";

export type MonsterPoolDeckState = {
  readonly cards: readonly MonsterPoolCard[];
  readonly location?: "ruins" | "weald" | "cove" | "warrens";
  readonly wealdInstances?: readonly WealdLevelOneMonsterInstance[];
  readonly coveInstances?: readonly (
    | import("../../../../data/src/cove/monsters/monster-pool").CoveLevelOneMonsterInstance
    | import("../../../../data/src/cove/monsters/monster-pool").CoveHigherMonsterInstance
  )[];
  readonly coveSourceVersion?: "higher-v1";
  readonly coveMonsterLevel?: 2 | 3;
  readonly wealdSourceVersion?: "higher-v1";
  readonly wealdMonsterLevel?: 2 | 3;
  readonly warrensSourceVersion?: "mixed-v1" | "level-two-v1";
  readonly monsterDrawScope?: MonsterDrawScope;
  readonly permanentlyRemovedCombatCardIds?: readonly string[];
};

/** 战役怪物牌堆实例（扣除 Boss 威胁永久移出的战斗卡 id，catalog 仍保留完整 24 张）。 */
export function dungeonMonsterPoolThrough(pool: MonsterPoolDeckState, maxLevel: number) {
  const removed = new Set(pool.permanentlyRemovedCombatCardIds ?? []);
  return monsterPoolInstances(pool, maxLevel).filter((entry) => !removed.has(entry.cardId));
}

export function combatCardIdForPoolInstance(
  pool: MonsterPoolDeckState,
  instanceId: string,
): string | undefined {
  if (pool.location === "weald" || pool.location === "cove" || pool.location === "warrens") {
    try {
      return monsterPoolInstances(
        pool,
        pool.wealdMonsterLevel ??
          pool.coveMonsterLevel ??
          (pool.warrensSourceVersion === "level-two-v1" ? 2 : 1),
      ).find((entry) => entry.instanceId === instanceId)?.cardId;
    } catch {
      return undefined;
    }
  }
  if (
    (pool.location !== undefined && pool.location !== "ruins" && pool.location !== "warrens") ||
    pool.wealdInstances !== undefined ||
    pool.coveInstances !== undefined ||
    pool.coveSourceVersion !== undefined ||
    pool.coveMonsterLevel !== undefined ||
    pool.wealdSourceVersion !== undefined ||
    pool.wealdMonsterLevel !== undefined ||
    pool.warrensSourceVersion !== undefined
  )
    return undefined;
  const match = /^monster-deck:p(\d+)$/.exec(instanceId);
  if (!match) return undefined;
  const page = Number(match[1]);
  const card = pool.cards.find((entry) => entry.pages.includes(page));
  return card?.combatCardId;
}

/** 保留完整核心来源目录；出征实例由明确地点过滤，不将已选地点全部混池。 */
function monsterPoolInstances(pool: MonsterPoolDeckState, maxLevel: number) {
  if (pool.location !== "warrens" && pool.warrensSourceVersion !== undefined)
    throw new Error("其他地点不能携带 Warrens 怪物池版本");
  if (pool.location === undefined || pool.location === "ruins") {
    if (
      pool.wealdInstances !== undefined ||
      pool.coveInstances !== undefined ||
      pool.coveSourceVersion !== undefined ||
      pool.coveMonsterLevel !== undefined ||
      pool.wealdSourceVersion !== undefined ||
      pool.wealdMonsterLevel !== undefined
    )
      throw new Error("遗迹状态不能携带扩展地点实例或版本");
    return ruinsMonsterPoolThrough(pool.cards, maxLevel);
  }
  if (pool.location === "warrens") {
    if (
      pool.wealdInstances !== undefined ||
      pool.coveInstances !== undefined ||
      pool.coveSourceVersion !== undefined ||
      pool.coveMonsterLevel !== undefined ||
      pool.wealdSourceVersion !== undefined ||
      pool.wealdMonsterLevel !== undefined ||
      (pool.warrensSourceVersion !== undefined &&
        pool.warrensSourceVersion !== "mixed-v1" &&
        pool.warrensSourceVersion !== "level-two-v1")
    )
      throw new Error("Warrens 怪物池不能携带扩展地点版本字段");
    const level = pool.warrensSourceVersion === "level-two-v1" ? 2 : 1;
    if (maxLevel !== level) throw new Error("Warrens 怪物池与出征等级不匹配");
    const core = monsterPoolCatalogSchema.parse(pool.cards);
    const common = warrensCommonMonsterInstances(core, level);
    if (pool.warrensSourceVersion === "level-two-v1")
      return [...common, ...WARRENS_LEVEL_TWO_MONSTER_INSTANCES];
    return pool.warrensSourceVersion === "mixed-v1"
      ? [...common, ...WARRENS_LEVEL_ONE_MONSTER_INSTANCES]
      : common;
  }
  if (pool.location === "cove") {
    const higher = pool.coveSourceVersion === "higher-v1";
    if (
      pool.wealdInstances !== undefined ||
      pool.wealdSourceVersion !== undefined ||
      pool.wealdMonsterLevel !== undefined
    )
      throw new Error("Cove 怪物池不能携带 Weald 版本字段");
    if (
      higher
        ? (maxLevel !== 2 && maxLevel !== 3) || pool.coveMonsterLevel !== maxLevel
        : maxLevel !== 1 ||
          pool.coveMonsterLevel !== undefined ||
          pool.coveSourceVersion !== undefined
    )
      throw new Error("Cove 怪物池等级与显式版本不符");
    const core = monsterPoolCatalogSchema.parse(pool.cards);
    const local = higher
      ? coveHigherMonsterInstancesSchema(maxLevel as 2 | 3).parse(pool.coveInstances)
      : coveLevelOneMonsterInstancesSchema.parse(pool.coveInstances);
    const commonIds = new Set(
      core
        .filter((card) => card.location === "common" && card.level === maxLevel)
        .map((card) => card.combatCardId),
    );
    return [
      ...ruinsMonsterPool(core, maxLevel).filter((entry) => commonIds.has(entry.cardId)),
      ...local.map((entry) => ({
        instanceId: entry.instanceId,
        cardId: entry.cardId,
        edge: entry.edge,
        stanceSlots: entry.stanceSlots,
        verified: true as const,
      })),
    ];
  }
  if (pool.location !== "weald") throw new Error("未知怪物牌堆地点");
  const higher = pool.wealdSourceVersion === "higher-v1";
  if (
    higher
      ? (maxLevel !== 2 && maxLevel !== 3) || pool.wealdMonsterLevel !== maxLevel
      : maxLevel !== 1 ||
        pool.wealdMonsterLevel !== undefined ||
        pool.wealdSourceVersion !== undefined
  )
    throw new Error("Weald 怪物池等级与显式版本不符");
  const core = monsterPoolCatalogSchema.parse(pool.cards);
  const local = higher
    ? wealdHigherMonsterInstancesSchema(maxLevel as 2 | 3).parse(pool.wealdInstances)
    : wealdLevelOneMonsterInstancesSchema.parse(pool.wealdInstances);
  if (pool.monsterDrawScope === "wealdLocalOnly") return [...local];
  const commonIds = new Set(
    core
      .filter((card) => card.location === "common" && card.level === maxLevel)
      .map((card) => card.combatCardId),
  );
  return [
    ...ruinsMonsterPool(core, maxLevel).filter((entry) => commonIds.has(entry.cardId)),
    ...local,
  ];
}
