import { buildCoveHigherMonsterInstances } from "../../../../data/src/cove/monsters/monster-pool";
import {
  monsterPoolCatalogSchema,
  ruinsMonsterPool,
  type MonsterPoolCard,
} from "../../../../data/src/core/monsters/monster-pool";
import { coveHigherMonsterInstancesSchema } from "../../../../data/src/cove/monsters/monster-pool";
import {
  normalizeContentPacks,
  type ContentPackId,
} from "../../../../data/src/shared/content-packs";
import normalizedCoveMediumHigher from "../../../../data/normalized/extension/cove/monster_medium_higher.json";
import normalizedCoveLargeHigher from "../../../../data/normalized/extension/cove/monster_large_higher.json";
import type { DungeonState } from "../../shared/dungeon/dungeon";

/** R9–R10、C1：II／III 同级通用 + 当地目录；当地 combatReady 仍为 false（Q-186）。 */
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
      .filter((card) => card.location === "common" && card.level === input.level)
      .map((card) => card.combatCardId),
  );
  const common = ruinsMonsterPool(core, input.level).filter((card) => commonIds.has(card.cardId));
  if (
    [...commonIds].some((id) => !common.some((card) => card.cardId === id)) ||
    new Set(common.map((c) => c.instanceId)).size !== common.length
  )
    throw new Error("Cove 通用战斗来源缺失或重复");
  const local = buildCoveHigherMonsterInstances(
    input.level,
    normalizedCoveMediumHigher,
    normalizedCoveLargeHigher,
  ).map((entry) => ({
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
      buildCoveHigherMonsterInstances(
        input.level,
        normalizedCoveMediumHigher,
        normalizedCoveLargeHigher,
      ),
    ),
    remaining: null,
    discarded: [],
    active: null,
  } satisfies NonNullable<DungeonState["monsterPool"]>;
}
