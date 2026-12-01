import { normalizedVirtueAfflictionCardSchema } from "../../shared/schema";
import type { NormalizedVirtueAfflictionCard } from "../../shared/schema";
import { approvedVirtues } from "./virtue-rules";

type Trigger = NonNullable<NonNullable<NormalizedVirtueAfflictionCard["rules"]>["turnStart"]>;

/** 把已核准的回合开始触发挂到十张意志卡上，并按同一份记录核对印刷效果行。 */
export function attachVerifiedResolveTriggers(
  cards: readonly NormalizedVirtueAfflictionCard[],
): NormalizedVirtueAfflictionCard[] {
  const byId = new Map<string, Trigger>();
  for (const entry of approvedVirtues) {
    const matches = cards.filter((card) => card.id === entry.id);
    if (matches.length !== 1 || byId.has(entry.id))
      throw new Error(`意志卡映射 id 缺失或重复：${entry.id}`);
    const card = matches[0]!;
    if (
      card.name !== entry.name ||
      card.role !== entry.role ||
      card.pages.length !== 1 ||
      card.pages[0] !== Number(entry.id.slice(-3)) ||
      card.verification.unverified
    )
      throw new Error(`意志卡名称 / 角色 / 页码 / 验证状态漂移：${entry.id}`);
    if (
      card.lines
        .flat()
        .some(
          (segment) =>
            segment.type === "icon" &&
            !["confirmed", "confirmed_rulebook"].includes(segment.icon.naming),
        )
    )
      throw new Error(`意志卡含未确认图标：${entry.id}`);
    const text = card.lines
      .flat()
      .map((segment) => (segment.type === "text" ? segment.text : `{${segment.icon.key}}`))
      .join("")
      .replace(/\s+/g, "");
    const arrow = entry.role === "virtue" ? "yellow" : "red";
    const expected =
      "fullText" in entry.printed
        ? entry.printed.fullText
        : `${entry.name}Atthestartofyourturn:{d10}{d10}1-${entry.rollMax}{card_back_marker_${arrow}_down_arrow}${entry.printed.suffix}`;
    if (text !== expected) throw new Error(`意志卡完整文本 / 图标漂移：${entry.id}`);
    byId.set(entry.id, { rollMin: 1, rollMax: entry.rollMax, effect: entry.effect });
  }
  return cards.map((card) => {
    const trigger = byId.get(card.id);
    return trigger
      ? normalizedVirtueAfflictionCardSchema.parse({
          ...card,
          rules: { ...card.rules, turnStart: trigger },
        })
      : card;
  });
}
