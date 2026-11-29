import type { NormalizedHeroSkillCard, NormalizedIcon } from "../../shared/schema";
import { HERO_ANNOTATIONS } from "./annotations";
import { heroSkillIdForPage } from "./hero-registry";

// R-206，使用目录页标记需修正的技能族。姿态值来自所属英雄的核准规则。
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
  const references = new Map<string, NormalizedIcon>();
  for (const icon of cards.flatMap((card) => card.top_row_icons)) {
    if (icon.key && icon.naming === "confirmed" && icon.key.startsWith("stance_")) {
      references.set(icon.key, icon);
    }
  }
  return cards.map((card) => {
    if (!reviewedIds.has(card.id)) return card;
    const stances = stancesById.get(card.id);
    if (!stances) throw new Error(`${card.id} 缺少核准姿态（R-206）`);
    const row = card.top_row_icons.filter((icon) => icon.key !== "text_plate");
    if (
      row.length !== slots.length ||
      row.some((icon, index) => !icon.key?.startsWith(`stance_${slots[index]}_`))
    ) {
      throw new Error(`${card.id} 审校姿态行漂移（R-048 / R-206）`);
    }
    return {
      ...card,
      top_row_icons: card.top_row_icons.map((icon) => {
        if (icon.key === "text_plate") return icon;
        const slot = slots[row.indexOf(icon)]!;
        const key = `stance_${slot}_${stances.includes(slot) ? "lit" : "unlit"}`;
        const reference = references.get(key);
        if (!reference) throw new Error(`缺少已确认的姿态图标 ${key}（R-048）`);
        return reference;
      }),
    };
  });
}
