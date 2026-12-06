import printed from "../../../../../data/normalized/extension/weald/pounder_i.json";
import { wealdPounderContentSchema } from "../../../../../data/src/weald/bosses/pounder/pounder";
import { monsterPoolCatalogSchema } from "../../../../../data/src/core/monsters/monster-pool";

/** 独立核准目录叶模块；不导入战斗／几何运行时或 Boss 注册器，避免初始化循环。 */
export const WEALD_POUNDER_I_CONTENT = wealdPounderContentSchema.parse(printed);

/** 仅验证完整核心来源与 I 级实体资格；不抽牌、洗牌或创建召唤物。 */
export function pounderIFusilierSource(cards: unknown) {
  const source = monsterPoolCatalogSchema
    .parse(cards)
    .find(
      (card) =>
        card.combatCardId === WEALD_POUNDER_I_CONTENT.abilities.reinforcements.fusilierCardId,
    );
  if (!source || source.location !== "common" || source.level !== 1 || source.pages.length < 2)
    throw new Error("Pounder I 需要完整核心同级 Brigand Fusilier 来源");
  return source;
}
