import { normalizedMonsterMediumFileSchema } from "../../../../data/src/shared/schema";
import { COVE_LEVEL_ONE_MONSTER_IDENTITIES } from "../../../../data/src/cove/monsters/monsters.build";
import medium from "../../../../data/normalized/extension/cove/monster_medium.json";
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
