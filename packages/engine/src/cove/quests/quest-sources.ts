import curios from "../../../../data/normalized/extension/cove/curio.json";
import rooms from "../../../../data/normalized/extension/cove/room.json";
import medium from "../../../../data/normalized/extension/cove/monster_medium.json";
import coreMedium from "../../../../data/normalized/corebox/monster_medium.json";
import coreLarge from "../../../../data/normalized/corebox/monster_large.json";
import { coveCurioFileSchema, type CurioCard } from "../../../../data/src/shared/curios/curio";
import { locationCurioPool } from "../../../../data/src/shared/curios/curio-pool";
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
  normalizedMonsterLargeFileSchema,
  normalizedMonsterMediumFileSchema,
  type NormalizedMonsterLargeCard,
  type NormalizedMonsterMediumCard,
} from "../../../../data/src/shared/schema";
import type { ContentPackId } from "../../shared/core/content-packs";
import type { CoreQuestSources } from "../../shared/dungeon/dungeon-quest-entry";
import type { DungeonBattleCatalog } from "../../shared/dungeon/dungeon";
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
  const found = new Set(common.map((card) => card.id));
  const missing = [...commonIds].filter((id) => !found.has(id));
  if (common.length !== found.size || (level !== 3 && missing.length))
    throw new Error("Cove 通用战斗目录缺失或重复");
  if (missing.length) {
    // 网页基础目录不带 III 级通用卡；只在 Cove III 级重建时补齐它们。
    const printed = [
      ...normalizedMonsterMediumFileSchema.parse(coreMedium).cards,
      ...normalizedMonsterLargeFileSchema.parse(coreLarge).cards,
    ];
    for (const id of missing) {
      const matches = printed.filter((card) => card.id === id);
      const card = matches[0];
      if (
        matches.length !== 1 ||
        !card ||
        card.verification.unverified ||
        !("skills" in card) ||
        card.level !== level ||
        card.speed === undefined ||
        !card.stanceGroups
      )
        throw new Error(`Cove III 级通用怪物缺少核准战斗卡：${id}`);
      const dodge = card.header_unlabeled_numbers.filter(
        ({ anchor }) =>
          anchor.type === "beside_icon" &&
          anchor.inside_icon?.key === "dodge" &&
          ["confirmed", "confirmed_rulebook"].includes(anchor.inside_icon.naming),
      );
      if (
        dodge.length !== 1 ||
        typeof dodge[0]?.numeric !== "number" ||
        !Number.isSafeInteger(dodge[0].numeric) ||
        dodge[0].numeric < 0
      )
        throw new Error(`Cove III 级通用怪物缺少核准 Dodge：${id}`);
      // 发布 JSON 的可选字段省略缺值，战斗投影沿用该数据形状。
      common.push({ ...card, dodge: dodge[0].numeric } as DungeonBattleCatalog["monsters"][number]);
    }
  }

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

export function mergeCoveExpeditionMonsters(
  base: DungeonBattleCatalog["monsters"],
  location: DungeonBattleCatalog["monsters"],
): DungeonBattleCatalog["monsters"] {
  const core = base.filter((card) => !card.id.includes(":cove:"));
  const coreIds = new Set(core.map((card) => card.id));
  return [...core, ...location.filter((card) => !coreIds.has(card.id))];
}
