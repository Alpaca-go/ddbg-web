import {
  normalizedMonsterLargeFileSchema,
  normalizedMonsterMediumFileSchema,
} from "../../../../data/src/shared/schema";
import {
  COVE_HIGHER_MONSTER_IDENTITIES,
  COVE_LEVEL_ONE_MONSTER_IDENTITIES,
} from "../../../../data/src/cove/monsters/monsters.build";
import medium from "../../../../data/normalized/extension/cove/monster_medium.json";
import mediumHigher from "../../../../data/normalized/extension/cove/monster_medium_higher.json";
import largeHigher from "../../../../data/normalized/extension/cove/monster_large_higher.json";
import type { MonsterCardView } from "../../shared/core/monster-skill";

/** Q-186 停点：仅身份占位供牌堆 cardId 解析，不开放普通怪战斗。 */
export function buildCoveEmbarkMonsterCatalog(): (MonsterCardView & {
  readonly name: string;
  readonly level: number;
  readonly dodge: number;
})[] {
  const file = normalizedMonsterMediumFileSchema.parse(medium);
  if (
    file.sources.raw !== "extract/extension/cove/raw/monster_medium.json" ||
    file.sources.parsed !== "extract/extension/cove/parsed/monster_medium.json"
  )
    throw new Error("Cove 出征怪物目录来源不符");
  return COVE_LEVEL_ONE_MONSTER_IDENTITIES.map((identity) => {
    const source = file.cards.find((card) => card.id === identity.id);
    if (!source || source.level !== 1) throw new Error(`Cove 出征目录缺卡：${identity.id}`);
    return {
      id: identity.id,
      name: identity.name,
      level: 1,
      life: 1,
      dodge: 0,
      speed: 0,
      stanceSlots: 1 as const,
      type_position_tags: [...source.type_position_tags],
      stanceGroups: [],
      resistances: [],
      immunities: [],
      skills: [],
      verification: { unverified: true },
    };
  });
}

/** Q-186 停点：II／III 身份占位；参考卡不进战斗目录，大型战斗卡入牌堆 cardId。 */
export function buildCoveHigherEmbarkMonsterCatalog(
  level: 2 | 3,
): (MonsterCardView & {
  readonly name: string;
  readonly level: number;
  readonly dodge: number;
})[] {
  if (level !== 2 && level !== 3) throw new Error("Cove 高等级出征目录只支持 II／III");
  const medium = normalizedMonsterMediumFileSchema.parse(mediumHigher);
  const large = normalizedMonsterLargeFileSchema.parse(largeHigher);
  const placeholder = (
    id: string,
    name: string,
    cardLevel: number,
    tags: readonly string[],
    stanceSlots: 1 | 2,
  ) => ({
    id,
    name,
    level: cardLevel,
    life: 1,
    dodge: 0,
    speed: 0,
    stanceSlots,
    type_position_tags: [...tags],
    stanceGroups: [],
    resistances: [],
    immunities: [],
    skills: [],
    verification: { unverified: true },
  });
  const combatIds =
    level === 2
      ? (["monster_large:cove:p001", "monster_large:cove:p002"] as const)
      : (["monster_medium:cove:p020"] as const);
  return combatIds.map((id) => {
    const identity = COVE_HIGHER_MONSTER_IDENTITIES.find((entry) => entry.id === id);
    if (!identity || identity.level !== level) throw new Error(`Cove 出征目录缺卡：${id}`);
    const file = id.startsWith("monster_large:") ? large : medium;
    const source = file.cards.find((card) => card.id === id);
    if (!source || source.level !== level) throw new Error(`Cove 出征目录缺卡：${id}`);
    return placeholder(
      id,
      identity.name,
      level,
      source.type_position_tags,
      id.startsWith("monster_large:") ? 2 : 1,
    );
  });
}
