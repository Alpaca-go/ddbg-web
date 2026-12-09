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
import { buildWarrensLevelOneCombatCatalog } from "./monster-sources";

export const WARRENS_LEVEL_ONE_MONSTER_INSTANCES = buildWarrensLevelOneCombatCatalog().flatMap(
  (card) => {
    const front = card.type_position_tags?.includes("Front") ?? false;
    const back = card.type_position_tags?.includes("Back") ?? false;
    if (front === back) throw new Error(`Warrens I 级怪物缺少唯一部署方向：${card.id}`);
    return card.pages.map((page) => ({
      instanceId: `monster-deck:warrens:p${String(page).padStart(3, "0")}`,
      cardId: card.id,
      edge: front ? ("front" as const) : ("back" as const),
      stanceSlots: 1 as const,
      verified: true as const,
    }));
  },
);

/** I 级基础池。旧沙盒沿用通用实例，正式 Warrens 出征显式启用混池。 */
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
