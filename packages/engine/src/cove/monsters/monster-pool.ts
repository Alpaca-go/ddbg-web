import { buildCoveLevelOneMonsterInstances } from "../../../../data/src/cove/monsters/monster-pool";
import {
  monsterPoolCatalogSchema,
  ruinsMonsterPool,
  type MonsterPoolCard,
} from "../../../../data/src/core/monsters/monster-pool";
import {
  normalizeContentPacks,
  type ContentPackId,
} from "../../../../data/src/shared/content-packs";
import normalizedCoveMedium from "../../../../data/normalized/extension/cove/monster_medium.json";
import type { DungeonState } from "../../shared/dungeon/dungeon";

/** R9–R10、C1：I 级 Cove 出征怪物池；当地实例 combatReady 仍为 false（Q-186）。 */
export function createCoveLevelOneMonsterPoolState(input: {
  readonly contentPacks: readonly ContentPackId[];
  readonly core: readonly MonsterPoolCard[];
}) {
  if (!normalizeContentPacks(input.contentPacks).includes("cove"))
    throw new Error("Cove 内容包未启用");
  const core = monsterPoolCatalogSchema.parse(input.core);
  const commonIds = new Set(
    core
      .filter((card) => card.location === "common" && card.level === 1)
      .map((card) => card.combatCardId),
  );
  const common = ruinsMonsterPool(core, 1).filter((card) => commonIds.has(card.cardId));
  if (
    [...commonIds].some((id) => !common.some((card) => card.cardId === id)) ||
    new Set(common.map((c) => c.instanceId)).size !== common.length
  )
    throw new Error("Cove 通用战斗来源缺失或重复");
  const local = buildCoveLevelOneMonsterInstances(normalizedCoveMedium);
  return {
    cards: core,
    location: "cove" as const,
    coveInstances: local,
    remaining: null,
    discarded: [],
    active: null,
  } satisfies NonNullable<DungeonState["monsterPool"]>;
}
