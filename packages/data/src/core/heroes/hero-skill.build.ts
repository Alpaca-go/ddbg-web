import type { HeroSkillCard, HeroSkillFile } from "../../shared/extract/parsed";
import type { RawFile } from "../../shared/extract/raw";
import {
  finishVerification,
  publishIcons,
  publishLines,
  publishNonEmptyLines,
  publishSegments,
  resolveLines,
} from "../../shared/icons";
import type { IconLookup } from "../../shared/icons";
import { heroSkillId } from "./hero-registry";
import type { NormalizedHeroSkillCard, NormalizedHeroSkillFile } from "../../shared/schema";
import { STATUS_EFFECTS } from "./annotations";
import { resolveReviewedStatusPrint } from "./annotations/reviewed-status-print";
import {
  rawIndex,
  requireRaw,
  faceIcons,
  printedLabels,
  unlabeledNumbers,
  publishUnlabeledNumbers,
  statsLine,
  cardStats,
} from "../../shared/card-normalization";

function isDoubleFaced(
  card: HeroSkillCard,
): card is Extract<HeroSkillCard, { card_kind: "double_faced_skill" }> {
  return "card_kind" in card;
}

export function buildHeroSkills(
  parsed: HeroSkillFile,
  raw: RawFile,
  lookup: IconLookup,
  sources: NormalizedHeroSkillFile["sources"],
): NormalizedHeroSkillFile {
  const rawCards = rawIndex(raw);
  const cards = parsed.cards.map((card) => {
    const printed = requireRaw(rawCards, card.id);
    const reasons = new Set<string>();
    const front = printed.faces.front;
    const back = printed.faces.back;
    if (!back) throw new Error(`${card.id} 缺少背面`);
    const canonicalId = canonicalSkillId(card);
    const reviews = STATUS_EFFECTS.filter(
      (entry) => entry.id === canonicalId && !entry.afterPrintFixes,
    );
    const reviewedPrint = reviews.length
      ? resolveReviewedStatusPrint(card.id, card.effect_lines_raw, front, lookup, reasons, reviews)
      : undefined;
    const shared = {
      id: card.id,
      pages: card.pages,
      copies: card.copies,
      name: card.name,
      level: card.level,
      source: { file: front.file, page: front.page },
      printed_labels: printedLabels(card),
      unlabeled_numbers: unlabeledNumbers(card, lookup, reasons),
      effect_lines:
        reviewedPrint?.effectLines ?? resolveLines(card.effect_lines_raw, lookup, reasons),
      top_row_icons: faceIcons(card.top_row_icons, lookup, reasons),
      name_row_icons: faceIcons(card.name_row_icons, lookup, reasons),
      stats_line: statsLine(card.stats_line_raw, lookup, reasons),
      front_icons: reviewedPrint?.frontIcons ?? faceIcons(front.icons, lookup, reasons),
      back_icons: faceIcons(back.icons, lookup, reasons),
      issues: card.issues,
    };
    if (isDoubleFaced(card)) {
      return {
        ...shared,
        hero: null,
        card_kind: "double_faced_skill" as const,
        back_face_skill: {
          name: card.back_face_skill.name,
          level: card.back_face_skill.level,
          lines: resolveLines(card.back_face_skill.lines_raw, lookup, reasons),
        },
        verification: finishVerification(reasons),
      };
    }
    return {
      ...shared,
      hero: card.hero,
      back_name: card.back_name,
      back_level: card.back_level,
      verification: finishVerification(reasons),
    };
  });
  return {
    schema: "ddbg-normalized-v2",
    category: "hero_skill",
    sources,
    stats: cardStats(cards),
    cards,
  };
}

/** 发布期瘦身：过滤全部 art_ignore 图标并移除构建期 iconId / artIgnore 字段。 */
export function publishHeroSkillCard(card: NormalizedHeroSkillCard): NormalizedHeroSkillCard {
  const base = {
    ...card,
    unlabeled_numbers: publishUnlabeledNumbers(card.unlabeled_numbers),
    effect_lines: publishLines(card.effect_lines),
    top_row_icons: publishIcons(card.top_row_icons),
    name_row_icons: publishIcons(card.name_row_icons),
    stats_line: card.stats_line ? publishSegments(card.stats_line) : null,
    front_icons: publishIcons(card.front_icons),
    back_icons: publishIcons(card.back_icons),
  };
  if ("card_kind" in base) {
    return {
      ...base,
      back_face_skill: {
        ...base.back_face_skill,
        lines: publishNonEmptyLines(base.back_face_skill.lines),
      },
    };
  }
  return base;
}

function canonicalSkillId(card: Pick<HeroSkillCard, "id" | "pages"> & { hero?: string | null }) {
  const page = card.pages[0]!;
  const globalPage = card.id.startsWith("hero_skill:musketeer:") ? 357 + page : page;
  return heroSkillId(card.hero ?? "ABOMINATION", globalPage);
}

/** 所有旧 ID 审批/状态接线完成后，再统一映射到 v1.1 canonical ID。 */
export function canonicalHeroSkillCards(cards: NormalizedHeroSkillFile["cards"]) {
  return cards.map((card) => ({ ...card, id: canonicalSkillId(card) }));
}
