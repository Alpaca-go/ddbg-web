import {
  buildCoveHigherMonsterInstances,
  buildCoveLevelOneMonsterInstances,
  coveHigherMonsterInstancesSchema,
} from "../../../../data/src/cove/monsters/monster-pool";
import {
  monsterPoolCatalogSchema,
  ruinsMonsterPool,
  ruinsMonsterPoolThrough,
  type MonsterPoolCard,
} from "../../../../data/src/core/monsters/monster-pool";
import {
  normalizeContentPacks,
  type ContentPackId,
} from "../../../../data/src/shared/content-packs";
import normalizedCoveMediumHigher from "../../../../data/normalized/extension/cove/monster_medium.json";
import normalizedCoveLargeHigher from "../../../../data/normalized/extension/cove/monster_large.json";
import type { DungeonState } from "../../shared/dungeon/dungeon";

const COVE_LEVEL_ONE_LOCAL_INSTANCES = buildCoveLevelOneMonsterInstances(
  normalizedCoveMediumHigher,
);
// 只缓存随程序交付且通过校验的静态目录。实例仅含标量，调用方获得独立记录。
const published = new Map<2 | 3, ReturnType<typeof buildCoveHigherMonsterInstances>>();

/** 仅返回指定等级的 Cove 当地实体清单（含 combatReady 标记）。 */
export function coveLocalMonsterInstancesForLevel(level: 1 | 2 | 3) {
  if (level === 1) return COVE_LEVEL_ONE_LOCAL_INSTANCES.map((row) => ({ ...row }));
  let rows = published.get(level);
  if (!rows) {
    rows = buildCoveHigherMonsterInstances(
      level,
      normalizedCoveMediumHigher,
      normalizedCoveLargeHigher,
    );
    published.set(level, rows);
  }
  return rows.map((row) => ({ ...row }));
}

/** 累计 1..level 的 Cove 当地实体清单（含 combatReady 标记）。 */
export function coveLocalMonsterInstancesThrough(level: 2 | 3) {
  return ([1, 2, 3] as const)
    .filter((entry) => entry <= level)
    .flatMap((entry) => coveLocalMonsterInstancesForLevel(entry));
}

/** 仅返回指定等级新增的通用 + Cove 当地怪物实例（供升幕计划展示）。 */
export function buildCoveHigherLevelAddedMonsters(input: {
  readonly contentPacks: readonly ContentPackId[];
  readonly core: readonly MonsterPoolCard[];
  readonly level: 2 | 3;
}) {
  if (!normalizeContentPacks(input.contentPacks).includes("cove"))
    throw new Error("Cove 内容包未启用");
  const core = monsterPoolCatalogSchema.parse(input.core);
  const commonIds = new Set(
    core
      .filter((card) => card.location === "common" && card.level === input.level)
      .map((card) => card.combatCardId),
  );
  const common = ruinsMonsterPool(core, input.level).filter((card) => commonIds.has(card.cardId));
  if (
    [...commonIds].some((id) => !common.some((card) => card.cardId === id)) ||
    new Set(common.map((c) => c.instanceId)).size !== common.length
  )
    throw new Error("Cove 通用战斗来源缺失或重复");
  const local = coveLocalMonsterInstancesForLevel(input.level).map((entry) => ({
    instanceId: entry.instanceId,
    cardId: entry.cardId,
    edge: entry.edge,
    stanceSlots: entry.stanceSlots,
    verified: true as const,
  }));
  return [...common, ...local];
}

/** R9–C1：II／III 累计 1..level 通用 + 当地目录。 */
export function buildCoveHigherMonsterPool(input: {
  readonly contentPacks: readonly ContentPackId[];
  readonly core: readonly MonsterPoolCard[];
  readonly level: 2 | 3;
}) {
  if (!normalizeContentPacks(input.contentPacks).includes("cove"))
    throw new Error("Cove 内容包未启用");
  const core = monsterPoolCatalogSchema.parse(input.core);
  const commonIds = new Set(
    core
      .filter((card) => card.location === "common" && card.level <= input.level)
      .map((card) => card.combatCardId),
  );
  const common = ruinsMonsterPoolThrough(core, input.level).filter((card) =>
    commonIds.has(card.cardId),
  );
  if (
    [...commonIds].some((id) => !common.some((card) => card.cardId === id)) ||
    new Set(common.map((c) => c.instanceId)).size !== common.length
  )
    throw new Error("Cove 通用战斗来源缺失或重复");
  const local = coveLocalMonsterInstancesThrough(input.level).map((entry) => ({
    instanceId: entry.instanceId,
    cardId: entry.cardId,
    edge: entry.edge,
    stanceSlots: entry.stanceSlots,
    verified: true as const,
  }));
  return [...common, ...local];
}

export function createCoveHigherMonsterPoolState(
  input: Parameters<typeof buildCoveHigherMonsterPool>[0],
) {
  buildCoveHigherMonsterPool(input);
  return {
    cards: monsterPoolCatalogSchema.parse(input.core),
    location: "cove" as const,
    coveSourceVersion: "higher-v1" as const,
    coveMonsterLevel: input.level,
    coveInstances: coveHigherMonsterInstancesSchema(input.level).parse(
      coveLocalMonsterInstancesForLevel(input.level),
    ),
    remaining: null,
    discarded: [],
    active: null,
  } satisfies NonNullable<DungeonState["monsterPool"]>;
}
