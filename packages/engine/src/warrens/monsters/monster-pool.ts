import {
  monsterPoolCatalogSchema,
  ruinsMonsterPool,
  type MonsterPoolCard,
} from "../../../../data/src/core/monsters/monster-pool";
import {
  normalizeContentPacks,
  type ContentPackId,
} from "../../../../data/src/shared/content-packs";
import type { DungeonState } from "../../shared/dungeon/dungeon";

/** R9–W4：I 级 Warrens 出征仅通用怪物池（尚无当地战斗卡接线）。 */
export function createWarrensLevelOneMonsterPoolState(input: {
  readonly contentPacks: readonly ContentPackId[];
  readonly core: readonly MonsterPoolCard[];
}) {
  if (!normalizeContentPacks(input.contentPacks).includes("warrens"))
    throw new Error("Warrens 内容包未启用");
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
    throw new Error("Warrens 通用战斗来源缺失或重复");
  return {
    cards: core,
    location: "warrens" as const,
    remaining: null,
    discarded: [],
    active: null,
  } satisfies NonNullable<DungeonState["monsterPool"]>;
}
