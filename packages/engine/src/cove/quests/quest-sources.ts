import curios from "../../../../data/normalized/extension/cove/curio.json";
import rooms from "../../../../data/normalized/extension/cove/room.json";
import medium from "../../../../data/normalized/extension/cove/monster_medium.json";
import { coveCurioFileSchema, type CurioCard } from "../../../../data/src/core/curios/curio";
import { locationCurioPool } from "../../../../data/src/core/curios/curio-pool";
import {
  COVE_MONSTER_CATALOG_EXCLUSIONS,
  type CoveMonsterCatalogExclusion,
} from "../../../../data/src/cove/monsters/excluded-monsters";
import {
  coveRoomFileSchema,
  type CoveBossRoomCard,
  type CoveRoomCard,
} from "../../../../data/src/cove/rooms/room";
import type { CoveRoomTileCatalogEntry } from "../../../../data/src/cove/tiles/room-tile";
import {
  normalizedMonsterMediumFileSchema,
  type NormalizedMonsterLargeCard,
  type NormalizedMonsterMediumCard,
} from "../../../../data/src/shared/schema";
import type { ContentPackId } from "../../shared/core/content-packs";
import type { CoreQuestSources } from "../../shared/dungeon/dungeon-quest-entry";
import {
  buildCoveEmbarkMonsterCatalog,
  buildCoveHigherEmbarkMonsterCatalog,
} from "../monsters/embark-monster-catalog";
import { createCoveHigherMonsterPoolState } from "../monsters/higher-monster-pool";
import { createCoveLevelOneMonsterPoolState } from "../monsters/monster-pool";

export type CoveQuestSources = {
  readonly curios: readonly CurioCard[];
  readonly rooms: readonly CoveRoomCard[];
  readonly bossRoomSources: readonly CoveBossRoomCard[];
  /** 印刷板块目录；仅登记身份，未接线几何或部署。 */
  readonly roomTileCatalog?: CoveRoomTileCatalogEntry[];
  readonly monsters: {
    readonly medium: readonly NormalizedMonsterMediumCard[];
    readonly large: readonly NormalizedMonsterLargeCard[];
    readonly excludedSources: readonly CoveMonsterCatalogExclusion[];
  };
};

export function loadCoveQuestSources(): CoveQuestSources {
  const roomCards = coveRoomFileSchema.parse(rooms).cards;
  return {
    curios: coveCurioFileSchema.parse(curios).cards,
    rooms: roomCards.filter((card) => !card.boss),
    bossRoomSources: roomCards.filter((card) => card.boss),
    monsters: {
      medium: normalizedMonsterMediumFileSchema.parse(medium).cards,
      large: [],
      excludedSources: COVE_MONSTER_CATALOG_EXCLUSIONS,
    },
  };
}

export function rebuildCoveQuestDecks(
  selected: CoreQuestSources,
  level: number,
  packs?: readonly ContentPackId[],
) {
  const local = selected.cove;
  if ((level !== 1 && level !== 2 && level !== 3) || !packs?.includes("cove") || !local)
    throw new Error("Cove 地点来源需要已选内容包、已登记任务等级与完整核准目录");

  const commonIds = new Set(
    selected.monsters
      .filter((card) => card.location === "common" && card.level === level)
      .map((card) => card.combatCardId),
  );
  const common = selected.catalog.monsters.filter((card) => commonIds.has(card.id));
  if (common.length !== commonIds.size) throw new Error("Cove 通用战斗目录缺失或重复");

  const coveCatalog =
    level === 1 ? buildCoveEmbarkMonsterCatalog() : buildCoveHigherEmbarkMonsterCatalog(level);
  const input = { contentPacks: packs, core: selected.monsters };
  return {
    catalog: {
      ...selected.catalog,
      monsters: [...common, ...coveCatalog],
    },
    curios: locationCurioPool(selected.curios, { location: "cove", cards: local.curios }),
    monsterPool:
      level === 1
        ? createCoveLevelOneMonsterPoolState(input)
        : createCoveHigherMonsterPoolState({ ...input, level }),
  };
}
