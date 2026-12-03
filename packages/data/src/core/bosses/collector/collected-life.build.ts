import type { NormalizedMonsterMediumCard } from "../../../shared/schema";

import { COLLECTED_CARDS } from "./collector";

// 提取的生命字段可能误取页脚技能编号，核对心形内的数值。
export function attachVerifiedCollectedLife(cards: readonly NormalizedMonsterMediumCard[]) {
  return cards.map((card) => {
    const row = COLLECTED_CARDS.find(({ id }) => id === card.id);
    if (!row || !("skills" in card)) return card;
    const numbers = card.header_unlabeled_numbers.filter(
      (n) =>
        n.anchor.type === "beside_icon" &&
        n.anchor.inside_icon?.key === "life" &&
        n.anchor.inside_icon.naming === "confirmed",
    );
    if (
      card.name !== row.name ||
      card.level !== row.level ||
      numbers.length !== 1 ||
      numbers[0]!.numeric !== row.life
    )
      throw new Error(`Collected Life 卡面漂移：${card.id}`);
    const anchor = numbers[0]!.anchor;
    if (anchor.type !== "beside_icon" || !anchor.inside_icon) throw new Error("Life 图标缺失");
    return { ...card, life: row.life, life_icon: anchor.inside_icon };
  });
}
