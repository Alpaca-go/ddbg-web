import type { NormalizedHeroSkillCard, NormalizedIcon } from "../../shared/schema";
import { HERO_ANNOTATIONS } from "./annotations";
import { heroSkillIdForPage } from "./hero-registry";

// 使用目录页标记需修正的技能族。姿态值来自所属英雄的核准规则。
const reviewedStarts = [
  211, 214, 217, 220, 229, 235, 238, 241, 244, 247, 250, 262, 265, 268, 271, 280, 283, 286, 292,
  295, 298, 301, 304, 307, 310, 313, 316, 319, 322, 325, 328, 331, 334, 337, 340, 343, 346, 349,
  352, 358, 361, 364, 367, 370, 373, 376,
];
const reviewedIds = new Set(
  reviewedStarts.flatMap((page) => [page, page + 1, page + 2].map(heroSkillIdForPage)),
);
const slots = ["support", "ranged", "defensive", "aggressive"] as const;
const stancesById = new Map(
  HERO_ANNOTATIONS.flatMap(({ entries }) => [
    ...(entries.directAttack ?? []),
    ...(entries.healSupport ?? []),
    ...(entries.buffGuard ?? []),
    ...(entries.control ?? []),
    ...(entries.special ?? []).filter((entry) => "stances" in entry),
  ]).flatMap((entry) => ("stances" in entry ? [[entry.id, entry.stances] as const] : [])),
);

export function attachReviewedHeroStances(
  cards: readonly NormalizedHeroSkillCard[],
): NormalizedHeroSkillCard[] {
  return cards.map((card) => {
    if (!reviewedIds.has(card.id)) return card;
    const stances = stancesById.get(card.id);
    if (!stances) throw new Error(`${card.id} 缺少核准姿态`);
    const row = card.top_row_icons.filter((icon) => icon.key !== "text_plate");
    if (
      row.length !== slots.length ||
      row.some(
        (icon, index) =>
          icon.key !== `stance_${slots[index]}` &&
          icon.key !== "stance_unlit" &&
          !(slots[index] === "ranged" && icon.key === "stance_ranged_abomination_row"),
      )
    ) {
      throw new Error(`${card.id} 审校姿态行漂移`);
    }
    return {
      ...card,
      top_row_icons: slots
        .filter((slot) => stances.includes(slot))
        .map((slot): NormalizedIcon => ({ key: `stance_${slot}`, naming: "confirmed" })),
    };
  });
}
