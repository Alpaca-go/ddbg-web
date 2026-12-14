import type {
  MonsterMediumCard,
  MonsterMediumFile,
  MonsterLargeCard,
  MonsterLargeFile,
} from "../extract/parsed";
import type { RawFile } from "../extract/raw";
import {
  finishVerification,
  noteIcon,
  publishIcons,
  publishLines,
  publishNonEmptyLines,
  resolveLines,
  toPublishedIcon,
} from "../icons";
import type { IconLookup } from "../icons";
import { withMonsterCardRules } from "../rules";
import type {
  NormalizedMonsterLargeCard,
  NormalizedMonsterLargeFile,
  NormalizedMonsterMediumCard,
  NormalizedMonsterMediumFile,
} from "../schema";
import { applyMonsterResistances, type MonsterResistanceEntry } from "./monster-resistances.build";
import { normalizedMonsterLargeFileSchema, normalizedMonsterMediumFileSchema } from "../schema";
import type { RawCard, ParsedUnlabeled } from "../card-normalization";
import {
  DICTIONARY_SOURCE,
  rawIndex,
  requireRaw,
  faceIcons,
  printedLabels,
  besideIcons,
  unlabeledNumbers,
  publishUnlabeledNumbers,
  cardStats,
} from "../card-normalization";

function publishMonsterCard<T extends NormalizedMonsterMediumCard | NormalizedMonsterLargeCard>(
  card: T,
): T {
  const shared = {
    ...card,
    copy_variants: card.copy_variants.map((variant) => ({
      ...variant,
      icon: variant.icon ? toPublishedIcon(variant.icon) : null,
    })),
    front_icons: publishIcons(card.front_icons),
    back_icons: publishIcons(card.back_icons),
  };
  if ("card_kind" in shared) {
    return {
      ...shared,
      lines: publishNonEmptyLines(shared.lines),
    } as T;
  }
  return {
    ...shared,
    life_icon: toPublishedIcon(shared.life_icon) ?? { key: null, naming: "unverified" },
    resistances: publishIcons(shared.resistances),
    immunities: publishIcons(shared.immunities),
    header_unlabeled_numbers: publishUnlabeledNumbers(shared.header_unlabeled_numbers),
    skills: shared.skills.map((skill) => ({
      ...skill,
      unlabeled_numbers: publishUnlabeledNumbers(skill.unlabeled_numbers),
      effect_lines: publishLines(skill.effect_lines),
      lines: publishNonEmptyLines(skill.lines),
    })),
    footer_lines: publishNonEmptyLines(shared.footer_lines),
    back_texts: publishNonEmptyLines(shared.back_texts),
  } as T;
}

function isLargeReference(
  card: MonsterMediumCard,
): card is Extract<MonsterMediumCard, { card_kind: "large_monster_reference" }> {
  return "card_kind" in card;
}

function monsterSkill(
  skill: {
    slot: number;
    name: string;
    target?: string | undefined;
    crit?: number | undefined;
    crit_value?: number | null | undefined;
    acc?: number | undefined;
    acc_value?: number | null | undefined;
    effect_lines_raw: readonly string[];
    lines_raw: readonly string[];
    unlabeled_numbers: readonly ParsedUnlabeled[];
  },
  lookup: IconLookup,
  reasons: Set<string>,
) {
  return {
    slot: skill.slot,
    name: skill.name,
    target: skill.target ?? null,
    printed_labels: printedLabels(skill),
    unlabeled_numbers: unlabeledNumbers(skill, lookup, reasons),
    effect_lines: resolveLines(skill.effect_lines_raw, lookup, reasons),
    lines: resolveLines(skill.lines_raw, lookup, reasons),
  };
}

function buildMonsterCard(
  card: Exclude<MonsterMediumCard, { card_kind: "large_monster_reference" }> | MonsterLargeCard,
  printed: RawCard,
  lookup: IconLookup,
) {
  const reasons = new Set<string>();
  const back = printed.faces.back;
  if (!back) throw new Error(`${card.id} 缺少背面`);
  const copyVariants = (card.copy_variants ?? []).map((variant) => {
    const icon = lookup.resolve(variant.iconId);
    noteIcon(icon, reasons);
    return { page: variant.page, face: variant.face, icon };
  });
  const lifeIcon = lookup.resolve(card.hp_icon);
  noteIcon(lifeIcon, reasons);
  for (const iconId of card.resistances_icons) noteIcon(lookup.resolve(iconId), reasons);
  for (const iconId of card.immunities_icons) noteIcon(lookup.resolve(iconId), reasons);
  return {
    id: card.id,
    pages: card.pages,
    copies: card.copies,
    name: card.name,
    level: card.level,
    type_position_raw: card.type_position_raw,
    type_position_tags: card.type_position_tags,
    copy_variants: copyVariants,
    life: card.hp,
    life_icon: lifeIcon,
    resistances: card.resistances_icons.map((iconId) => lookup.resolve(iconId)),
    immunities: card.immunities_icons.map((iconId) => lookup.resolve(iconId)),
    header_unlabeled_numbers: besideIcons(card.header_unlabeled_numbers, lookup, reasons),
    skills: card.skills.map((skill) => monsterSkill(skill, lookup, reasons)),
    footer_lines: resolveLines(card.footer_lines_raw, lookup, reasons),
    back_texts: resolveLines(card.back_texts, lookup, reasons),
    front_icons: faceIcons(printed.faces.front.icons, lookup, reasons),
    back_icons: faceIcons(back.icons, lookup, reasons),
    issues: card.issues,
    verification: finishVerification(reasons),
  };
}

type MonsterBuildOptions<Card, CombatCard = Card> = {
  sourceRoot: string;
  mapCombatCard?: (card: CombatCard, printed: RawCard) => CombatCard;
  mapCatalog?: (cards: readonly Card[]) => readonly Card[];
  resistances?: readonly MonsterResistanceEntry[];
};

type MediumCombatCard = Extract<NormalizedMonsterMediumCard, { skills: unknown }>;

export function buildMonsterMedium(
  parsed: MonsterMediumFile,
  raw: RawFile,
  lookup: IconLookup,
  {
    sourceRoot,
    mapCombatCard,
    mapCatalog,
    resistances = [],
  }: MonsterBuildOptions<NormalizedMonsterMediumCard, MediumCombatCard>,
): NormalizedMonsterMediumFile {
  const rawCards = rawIndex(raw);
  const cards = parsed.cards.map((card) => {
    const printed = requireRaw(rawCards, card.id);
    if (isLargeReference(card)) {
      const reasons = new Set<string>();
      const back = printed.faces.back;
      if (!back) throw new Error(`${card.id} 缺少背面`);
      return {
        id: card.id,
        pages: card.pages,
        copies: card.copies,
        name: card.name,
        level: card.level,
        type_position_raw: card.type_position_raw,
        type_position_tags: card.type_position_tags,
        copy_variants: [],
        card_kind: "large_monster_reference" as const,
        lines: resolveLines(card.lines_raw, lookup, reasons),
        front_icons: faceIcons(printed.faces.front.icons, lookup, reasons),
        back_icons: faceIcons(back.icons, lookup, reasons),
        issues: card.issues,
        verification: finishVerification(reasons),
      };
    }
    const normalized = buildMonsterCard(card, printed, lookup);
    return mapCombatCard ? mapCombatCard(normalized, printed) : normalized;
  });
  const mapped = applyMonsterResistances(
    (mapCatalog ? mapCatalog(cards) : cards).map((card) => withMonsterCardRules(card)),
    resistances,
  ).map(publishMonsterCard);
  return normalizedMonsterMediumFileSchema.parse({
    schema: "ddbg-normalized-v2",
    category: "monster_medium",
    sources: {
      parsed: `${sourceRoot}/parsed/monster_medium.json`,
      raw: `${sourceRoot}/raw/monster_medium.json`,
      dictionary: DICTIONARY_SOURCE,
    },
    stats: cardStats(mapped),
    cards: mapped,
  });
}

export function buildMonsterLarge(
  parsed: MonsterLargeFile,
  raw: RawFile,
  lookup: IconLookup,
  {
    sourceRoot,
    mapCombatCard,
    mapCatalog,
    resistances = [],
  }: MonsterBuildOptions<NormalizedMonsterLargeCard>,
): NormalizedMonsterLargeFile {
  const rawCards = rawIndex(raw);
  const cards = parsed.cards.map((card) => {
    const printed = requireRaw(rawCards, card.id);
    const normalized = buildMonsterCard(card, printed, lookup);
    return mapCombatCard ? mapCombatCard(normalized, printed) : normalized;
  });
  const mapped = applyMonsterResistances(
    (mapCatalog ? mapCatalog(cards) : cards).map((card) => withMonsterCardRules(card)),
    resistances,
  ).map(publishMonsterCard);
  return normalizedMonsterLargeFileSchema.parse({
    schema: "ddbg-normalized-v2",
    category: "monster_large",
    sources: {
      parsed: `${sourceRoot}/parsed/monster_large.json`,
      raw: `${sourceRoot}/raw/monster_large.json`,
      dictionary: DICTIONARY_SOURCE,
    },
    stats: cardStats(mapped),
    cards: mapped,
  });
}
