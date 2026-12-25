import wealdMedium from "../../../../data/normalized/extension/weald/monster_medium.json";
import wealdLarge from "../../../../data/normalized/extension/weald/monster_large.json";
import wealdCurios from "../../../../data/normalized/extension/weald/curio.json";
import { wealdCurioFileSchema, type CurioCard } from "../../../../data/src/shared/curios/curio";
import { locationCurioPool } from "../../../../data/src/shared/curios/curio-pool";
import type { ContentPackId } from "../../shared/core/content-packs";
import type { CoreQuestSources } from "../../shared/dungeon/dungeon-quest-entry";
import { buildWealdMonsterCatalog } from "../monsters/monster-catalog";
import { buildWealdCroneCatalog } from "../monsters/p015-crone-catalog";
import { createWealdLevelOneMonsterPoolState } from "../monsters/monster-pool";
import { createWealdHigherMonsterPoolState } from "../monsters/higher-monster-pool";
import { buildWealdHigherMonsterCatalog } from "../monsters/higher-monster-catalog";
import { buildWealdTaskMonsterCatalog } from "../monsters/task-monster-catalog";

export type WealdQuestSources = {
  readonly medium: unknown;
  readonly large: unknown;
  readonly curios: readonly CurioCard[];
};

export function loadWealdQuestSources(): WealdQuestSources {
  return {
    medium: wealdMedium,
    large: wealdLarge,
    curios: wealdCurioFileSchema.parse(wealdCurios).cards,
  };
}

export type WealdDeckVersion = "weald-higher-v1" | "weald-tasks-v1";

/** R9–W3：从可信来源及开局包选择重建；不读取快照自带的目录作来源。 */
export function rebuildWealdQuestDecks(
  selected: CoreQuestSources,
  level: number,
  packs?: readonly ContentPackId[],
  version?: WealdDeckVersion,
) {
  const higher =
    (version === "weald-higher-v1" || version === "weald-tasks-v1") && (level === 2 || level === 3);
  if (
    (level !== 1 && !higher) ||
    !packs?.includes("weald") ||
    !selected.weald ||
    (version !== undefined && !higher)
  )
    throw new Error("Weald 地点来源需要已选内容包、完整核准目录及 I 级任务");
  const local = selected.weald;
  const input = {
    core: selected.monsters,
    medium: local.medium,
    large: local.large,
    contentPacks: packs,
  };
  const monsterPool = higher
    ? createWealdHigherMonsterPoolState({ ...input, level: level as 2 | 3 })
    : createWealdLevelOneMonsterPoolState(input);
  const commonIds = new Set(
    selected.monsters
      .filter((card) => card.location === "common" && card.level <= level)
      .map((card) => card.combatCardId),
  );
  const common = selected.catalog.monsters.filter((card) => commonIds.has(card.id));
  if (
    common.length !== commonIds.size ||
    new Set(common.map((card) => card.id)).size !== commonIds.size
  )
    throw new Error("Weald 通用战斗来源缺失或重复");
  const wealdHigherCatalog =
    level === 3
      ? [...buildWealdHigherMonsterCatalog(2), ...buildWealdHigherMonsterCatalog(3)]
      : buildWealdHigherMonsterCatalog(2);
  const wealdAccumulatedCatalog = [
    ...buildWealdMonsterCatalog(local.medium, local.large),
    ...wealdHigherCatalog,
  ];
  const uniqueWealdCatalog = wealdAccumulatedCatalog.filter(
    (card, index, all) => all.findIndex((other) => other.id === card.id) === index,
  );
  return {
    catalog: {
      ...selected.catalog,
      monsters: [
        ...common,
        ...(version === "weald-tasks-v1"
          ? buildWealdTaskMonsterCatalog(local.medium, local.large)
          : higher
            ? uniqueWealdCatalog
            : [...buildWealdMonsterCatalog(local.medium, local.large), buildWealdCroneCatalog()]),
      ],
    },
    curios: locationCurioPool(selected.curios, { location: "weald", cards: local.curios }),
    monsterPool,
  };
}
