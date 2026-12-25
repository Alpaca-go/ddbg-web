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
import type { DungeonState } from "../../shared/dungeon/dungeon";
import {
  approvedWarrensCombatCard,
  buildWarrensLevelOneCombatCatalog,
  warrensMonsterQuestSources,
} from "./monster-sources";
import { normalizedMonsterMediumFileSchema } from "../../../../data/src/shared/schema";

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

const levelTwoReferences = [
  { page: 16, cardId: "monster_large:warrens:p008" },
  { page: 17, cardId: "monster_large:warrens:p001" },
] as const;

const mediumCards = normalizedMonsterMediumFileSchema.parse(
  warrensMonsterQuestSources.medium,
).cards;
export const WARRENS_LEVEL_TWO_MONSTER_INSTANCES = levelTwoReferences.map(({ page, cardId }) => {
  const reference = mediumCards.find((entry) => entry.pages.includes(page));
  const combat = approvedWarrensCombatCard(cardId);
  if (
    !reference ||
    !("card_kind" in reference) ||
    reference.card_kind !== "large_monster_reference" ||
    reference.pages.length !== 1 ||
    reference.level !== 2 ||
    combat.level !== 2 ||
    reference.name !== combat.name ||
    !reference.type_position_tags.includes("Front") ||
    !reference.type_position_tags.includes("Large") ||
    !combat.type_position_tags?.includes("Front") ||
    !combat.type_position_tags.includes("Large")
  )
    throw new Error(`Warrens II 级参考卡或战斗卡不匹配：p${page}`);
  return {
    instanceId: `monster-deck:warrens:p${String(page).padStart(3, "0")}`,
    cardId,
    edge: "front" as const,
    stanceSlots: 2 as const,
    verified: true as const,
  };
});

const skiver = approvedWarrensCombatCard("monster_medium:warrens:p018");
if (skiver.level !== 3 || !skiver.type_position_tags?.includes("Back"))
  throw new Error("Warrens III 级 Swine Skiver 需要核准的后排战斗卡");

const levelThreeInstances = skiver.pages.map((page) => ({
  instanceId: `monster-deck:warrens:p${String(page).padStart(3, "0")}`,
  cardId: skiver.id,
  edge: "back" as const,
  stanceSlots: 1 as const,
  verified: true as const,
}));

const localInstances = {
  "mixed-v1": { level: 1, cards: WARRENS_LEVEL_ONE_MONSTER_INSTANCES },
  "level-two-v1": { level: 2, cards: WARRENS_LEVEL_TWO_MONSTER_INSTANCES },
  "level-three-v1": { level: 3, cards: levelThreeInstances },
} as const;

export type WarrensMonsterPoolVersion = keyof typeof localInstances;

export function readWarrensLocalMonsterPool(version: WarrensMonsterPoolVersion | undefined) {
  return version && Object.hasOwn(localInstances, version) ? localInstances[version] : undefined;
}

/** 累计 1..version 等级的 Warrens 当地怪物实例（附带各自印刷等级供部署核验）。 */
export function readWarrensLocalMonsterPoolThrough(version: WarrensMonsterPoolVersion | undefined) {
  const current = readWarrensLocalMonsterPool(version);
  if (!current) return undefined;
  const levels = [
    ...(current.level >= 1 ? [{ level: 1 as const, cards: localInstances["mixed-v1"].cards }] : []),
    ...(current.level >= 2
      ? [{ level: 2 as const, cards: localInstances["level-two-v1"].cards }]
      : []),
    ...(current.level >= 3
      ? [{ level: 3 as const, cards: localInstances["level-three-v1"].cards }]
      : []),
  ];
  return {
    level: current.level,
    cards: levels.flatMap(({ level, cards }) => cards.map((card) => ({ ...card, level }))),
  };
}

export function warrensCommonMonsterInstances(core: readonly MonsterPoolCard[], level: 1 | 2 | 3) {
  const commonIds = new Set(
    core
      .filter((card) => card.location === "common" && card.level === level)
      .map((card) => card.combatCardId),
  );
  const common = ruinsMonsterPool(core, level).filter((card) => commonIds.has(card.cardId));
  if (
    [...commonIds].some((id) => !common.some((card) => card.cardId === id)) ||
    new Set(common.map((c) => c.instanceId)).size !== common.length
  )
    throw new Error("Warrens 通用战斗来源缺失或重复");
  return common;
}

export function warrensCommonMonsterInstancesThrough(
  core: readonly MonsterPoolCard[],
  maxLevel: 1 | 2 | 3,
) {
  const commonIds = new Set(
    core
      .filter((card) => card.location === "common" && card.level <= maxLevel)
      .map((card) => card.combatCardId),
  );
  const common = ruinsMonsterPoolThrough(core, maxLevel).filter((card) =>
    commonIds.has(card.cardId),
  );
  if (
    [...commonIds].some((id) => !common.some((card) => card.cardId === id)) ||
    new Set(common.map((c) => c.instanceId)).size !== common.length
  )
    throw new Error("Warrens 通用战斗来源缺失或重复");
  return common;
}

/** I 级基础池。旧沙盒沿用通用实例，正式 Warrens 出征显式启用混池。 */
export function createWarrensMonsterPoolState(input: {
  readonly contentPacks: readonly ContentPackId[];
  readonly core: readonly MonsterPoolCard[];
  readonly level: 1 | 2 | 3;
}) {
  if (!normalizeContentPacks(input.contentPacks).includes("warrens"))
    throw new Error("Warrens 内容包未启用");
  const core = monsterPoolCatalogSchema.parse(input.core);
  warrensCommonMonsterInstances(core, input.level);
  return {
    cards: core,
    location: "warrens" as const,
    ...(input.level === 2 ? { warrensSourceVersion: "level-two-v1" as const } : {}),
    ...(input.level === 3 ? { warrensSourceVersion: "level-three-v1" as const } : {}),
    remaining: null,
    discarded: [],
    active: null,
  } satisfies NonNullable<DungeonState["monsterPool"]>;
}
