import {
  monsterPoolCatalogSchema,
  ruinsMonsterPoolThrough,
  type MonsterPoolCard,
} from "../../../../data/src/core/monsters/monster-pool";
import {
  readWarrensLocalMonsterPool,
  readWarrensLocalMonsterPoolThrough,
  warrensCommonMonsterInstancesThrough,
  type WarrensMonsterPoolVersion,
} from "../../warrens/monsters/monster-pool";
import {
  wealdLevelOneMonsterInstancesSchema,
  wealdHigherMonsterInstancesSchema,
  type WealdLevelOneMonsterInstance,
} from "../../../../data/src/weald/monsters/monster-pool";
import { wealdLocalMonsterInstancesThrough } from "../../weald/monsters/higher-monster-pool";
import {
  coveHigherMonsterInstancesSchema,
  coveLevelOneMonsterInstancesSchema,
} from "../../../../data/src/cove/monsters/monster-pool";
import { coveLocalMonsterInstancesForLevel } from "../../cove/monsters/higher-monster-pool";
import { replayLookup } from "./card-validation";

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
  readonly warrensSourceVersion?: WarrensMonsterPoolVersion;
  readonly warrensExcludeLevelOneLarge?: true;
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
          readWarrensLocalMonsterPool(pool.warrensSourceVersion)?.level ??
          1,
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
    pool.warrensSourceVersion !== undefined ||
    pool.warrensExcludeLevelOneLarge !== undefined
  )
    return undefined;
  const match = /^monster-deck:p(\d+)$/.exec(instanceId);
  if (!match) return undefined;
  const page = Number(match[1]);
  const card = pool.cards.find((entry) => entry.pages.includes(page));
  return card?.combatCardId;
}

/** 保留完整核心来源目录；出征实例由明确地点过滤，不将已选地点全部混池。 */
const monsterPoolInstances = replayLookup(buildMonsterPoolInstances);
function buildMonsterPoolInstances(pool: MonsterPoolDeckState, maxLevel: number) {
  if (
    pool.location !== "warrens" &&
    (pool.warrensSourceVersion !== undefined || pool.warrensExcludeLevelOneLarge)
  )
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
    const local = readWarrensLocalMonsterPool(pool.warrensSourceVersion);
    if (
      pool.wealdInstances !== undefined ||
      pool.coveInstances !== undefined ||
      pool.coveSourceVersion !== undefined ||
      pool.coveMonsterLevel !== undefined ||
      pool.wealdSourceVersion !== undefined ||
      pool.wealdMonsterLevel !== undefined ||
      (pool.warrensSourceVersion !== undefined && !local) ||
      (pool.warrensExcludeLevelOneLarge && local?.level !== 3)
    )
      throw new Error("Warrens 怪物池不能携带扩展地点版本字段");
    const level = local?.level ?? 1;
    if (maxLevel !== level) throw new Error("Warrens 怪物池与出征等级不匹配");
    const core = monsterPoolCatalogSchema.parse(pool.cards);
    const common = warrensCommonMonsterInstancesThrough(core, level);
    const localThrough = readWarrensLocalMonsterPoolThrough(pool.warrensSourceVersion);
    const cards = localThrough
      ? [
          ...common,
          ...localThrough.cards.map(({ instanceId, cardId, edge, stanceSlots, verified }) => ({
            instanceId,
            cardId,
            edge,
            stanceSlots,
            verified,
          })),
        ]
      : common;
    if (!pool.warrensExcludeLevelOneLarge) return cards;
    const levelOneLarge = new Set(
      core
        .filter(({ level, stanceSlots }) => level === 1 && stanceSlots === 2)
        .map(({ combatCardId }) => combatCardId),
    );
    for (const card of readWarrensLocalMonsterPool("mixed-v1")?.cards ?? []) {
      if (card.stanceSlots === 2) levelOneLarge.add(card.cardId);
    }
    return cards.filter(({ cardId }) => !levelOneLarge.has(cardId));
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
    const currentLocal = higher
      ? coveHigherMonsterInstancesSchema(maxLevel as 2 | 3).parse(pool.coveInstances)
      : coveLevelOneMonsterInstancesSchema.parse(pool.coveInstances);
    const local = higher
      ? [
          ...coveLocalMonsterInstancesForLevel(1),
          ...(maxLevel === 3 ? coveLocalMonsterInstancesForLevel(2) : []),
          ...currentLocal,
        ]
      : currentLocal;
    const commonIds = new Set(
      core
        .filter((card) => card.location === "common" && card.level <= maxLevel)
        .map((card) => card.combatCardId),
    );
    return [
      ...ruinsMonsterPoolThrough(core, maxLevel).filter((entry) => commonIds.has(entry.cardId)),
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
  const currentLocal = higher
    ? wealdHigherMonsterInstancesSchema(maxLevel as 2 | 3).parse(pool.wealdInstances)
    : wealdLevelOneMonsterInstancesSchema.parse(pool.wealdInstances);
  const local = higher
    ? [
        ...wealdLocalMonsterInstancesThrough(maxLevel as 2 | 3).filter(
          (entry) => !currentLocal.some((curr) => curr.instanceId === entry.instanceId),
        ),
        ...currentLocal,
      ]
    : currentLocal;
  if (pool.monsterDrawScope === "wealdLocalOnly") return [...local];
  const commonIds = new Set(
    core
      .filter((card) => card.location === "common" && card.level <= maxLevel)
      .map((card) => card.combatCardId),
  );
  return [
    ...ruinsMonsterPoolThrough(core, maxLevel).filter((entry) => commonIds.has(entry.cardId)),
    ...local,
  ];
}
