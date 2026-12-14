import { resolveGlyphEffect } from "../../../shared/dictionary/glyph-map";
import { parseAnnotatedHeroSkillCard } from "../../../shared/schema";
import type { NormalizedHeroSkillCard, Segment } from "../../../shared/schema";
import type { BountyStatusRow } from "./types";
import { formatPrintedStatus } from "./status-print";

const signature = (line: readonly Segment[]) =>
  line
    .map((s) => (s.type === "text" ? s.text : `{${s.icon.key}}`))
    .join("")
    .replace(/\s+/g, "");

/**
 * 赏金猎人限定状态卡与 Collect Bounty II 核图数值。
 * 前者按行数据修正目标框图标；后者是单卡一次性修正，保留在算法里。
 */
export function applyBountyStatuses(
  cards: readonly NormalizedHeroSkillCard[],
  rows: readonly BountyStatusRow[],
): NormalizedHeroSkillCard[] {
  // 保留原始 Acc 1O 转录，只修正已核图的数值阈值。
  cards = cards.map((card) => {
    if (card.id !== "hero_skill:core:h03:p044") return card;
    const acc = card.printed_labels.filter((l) => l.label === "Acc");
    if (
      card.name !== "Collect Bounty" ||
      card.hero !== "BOUNTY HUNTER" ||
      card.level !== 2 ||
      JSON.stringify(card.pages) !== "[44]" ||
      card.verification.unverified ||
      signature(card.stats_line ?? []) !==
        "{range}0{target_monster}Crit1{damage}14Acc1O{damage}8" ||
      acc.length !== 1 ||
      acc[0]!.raw !== "Acc 1O" ||
      ![null, 10].includes(acc[0]!.value)
    )
      throw new Error("Collect Bounty II 核图数值来源漂移");
    const hit = card.unlabeled_numbers.filter(
      (n) =>
        n.text === "8" &&
        n.numeric === 8 &&
        ((n.anchor.type === "printed_label" && n.anchor.label === "Acc") ||
          (n.anchor.type === "beside_icon" &&
            n.anchor.left_icon === null &&
            n.anchor.inside_icon?.key === "damage")),
    );
    if (hit.length !== 1) throw new Error("Collect Bounty II 命中伤害来源漂移");
    return parseAnnotatedHeroSkillCard({
      ...card,
      printed_labels: card.printed_labels.map((l) => (l.label === "Acc" ? { ...l, value: 10 } : l)),
      unlabeled_numbers: card.unlabeled_numbers.map((n) =>
        n === hit[0] ? { ...n, anchor: { type: "printed_label", label: "Acc" } } : n,
      ),
    });
  });
  for (const row of rows)
    if (cards.filter((c) => c.id === row.id).length !== 1)
      throw new Error(`赏金猎人限定状态卡必须唯一存在：${row.id}`);
  const rowsById = new Map(rows.map((row) => [row.id, row]));
  return cards.map((card) => {
    const row = rowsById.get(card.id);
    if (!row) return card;
    const lineCount = Math.max(...row.effects.map((effect) => effect.lineIndex)) + 1;
    const expectedLines = Array.from({ length: lineCount }, (_, index) => {
      const effects = row.effects.filter(({ lineIndex }) => lineIndex === index);
      const scope = effects[0]?.scope;
      if (scope === undefined || effects.some((effect) => effect.scope !== scope))
        throw new Error(`赏金猎人状态行作用域不符：${card.id}`);
      const prefix = scope === "self" ? "{self_effects}Self" : "{target_effects}";
      return prefix + effects.map(formatPrintedStatus).join(",").replace(/\s+/g, "");
    });
    if (
      card.hero !== "BOUNTY HUNTER" ||
      card.name !== row.name ||
      card.back_name !== row.name ||
      card.back_level !== row.level ||
      card.copies !== 1 ||
      card.level !== row.level ||
      card.pages.length !== 1 ||
      card.pages[0] !== row.page ||
      card.verification.unverified ||
      !card.stats_line ||
      signature(card.stats_line) !== row.stats ||
      JSON.stringify(card.printed_labels.map((l) => [l.label, l.value])) !==
        JSON.stringify(row.labels) ||
      card.effect_lines.length !== expectedLines.length ||
      card.effect_lines.some((line, i) => {
        const expected = expectedLines[i]!;
        const current = signature(line);
        return (
          current !== expected && (i !== 0 || current !== expected.replace("{debuff}", "{buff}"))
        );
      })
    )
      throw new Error(`赏金猎人卡名/等级/页码/统计/完整效果行漂移：${card.id}`);
    const [debuff, duplicate] = row.effects.filter(
      ({ kind, scope }) => kind === "debuff" && scope === "target",
    );
    const glyph = debuff && card.effect_lines[debuff.lineIndex]?.[debuff.segmentIndex];
    const glyphId =
      glyph?.type === "icon" && "iconId" in glyph.icon ? String(glyph.icon.iconId) : null;
    const resolvedGlyph = glyphId ? resolveGlyphEffect(glyphId) : null;
    if (
      !debuff ||
      duplicate ||
      glyph?.type !== "icon" ||
      (resolvedGlyph
        ? resolvedGlyph.kind !== "semantic" ||
          (resolvedGlyph.effect.key !== "buff" && resolvedGlyph.effect.key !== "debuff")
        : glyph.icon.key !== "buff" && glyph.icon.key !== "debuff") ||
      card.effect_lines.some((line) =>
        line.some(
          (s) => s.type === "icon" && !["confirmed", "confirmed_rulebook"].includes(s.icon.naming),
        ),
      )
    )
      throw new Error("限定减益图标缺失/重复或同行未确认");
    const effect_lines = card.effect_lines.map((line, i) =>
      i !== debuff.lineIndex
        ? line
        : line.map((s, j) =>
            j === debuff.segmentIndex && s.type === "icon"
              ? {
                  ...s,
                  icon: {
                    ...s.icon,
                    key: "debuff",
                    ...("artIgnore" in s.icon ? { artIgnore: false } : {}),
                  },
                }
              : s,
          ),
    );
    const annotation_status_effects = row.effects.map((effect) => {
      const segment = effect_lines[effect.lineIndex]?.[effect.segmentIndex];
      if (segment?.type !== "icon" || segment.icon.key !== effect.kind)
        throw new Error("限定状态图标位置不符");
      return effect;
    });
    const isMarkForDeath =
      card.id === "hero_skill:core:h03:p046" || card.id === "hero_skill:core:h03:p048";
    if (isMarkForDeath) {
      const ranges = card.unlabeled_numbers.filter(
        (n) =>
          n.anchor.type === "beside_icon" &&
          n.anchor.left_icon?.key === "range" &&
          n.anchor.inside_icon === null,
      );
      if (ranges.length !== 1 || ranges[0]!.text !== "0-2" || ranges[0]!.numeric !== null)
        throw new Error("Mark for Death I区间射程漂移");
    }
    if (card.rules?.statuses) return card;
    return parseAnnotatedHeroSkillCard({
      ...card,
      effect_lines,
      annotation_status_effects,
      ...(isMarkForDeath ? { annotation_range: { min: 0, max: 2, source: "print_front" } } : {}),
    });
  });
}
