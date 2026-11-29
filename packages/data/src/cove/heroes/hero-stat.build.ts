import {
  assertPrintedHeroAttributes,
  reviewedHeroAttributeLookup,
  type HeroAttributeApprovalRow,
} from "../../core/heroes/hero-attribute-print.build";
import { printSourceIcon } from "../../shared/print-icons";
import { z } from "zod";
import type { RawFile } from "../../shared/extract/raw";
import { levelSchema } from "../../shared/extract/common";
import type { IconDictionary } from "../../shared/dictionary/schema";
import { createIconLookup, finishVerification, noteIcon, resolveLines } from "../../shared/icons";
import { normalizedIconSchema, verificationSchema } from "../../shared/schema";
import { buildHigherHeroDefence } from "../../core/heroes/hero-higher-defence.build";
import {
  higherHeroDefenceSchema,
  readHigherHeroDefence,
} from "../../core/heroes/hero-higher-defence";
import { heroStatId } from "../../core/heroes/hero-registry";
import { withHeroStatRules } from "../../shared/rules";

const STAT_FRONT =
  "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_05_EN_COVE/DD_EN_COVE_CARDS_100x180_Hero_STAT_FRONT.pdf";
const STAT_BACK =
  "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_05_EN_COVE/DD_EN_COVE_CARDS_100x180_Hero_STAT_BACK.pdf";

/** TDH 免疫栏标题装饰；不入词典，不参与 STAT 核实（R-048 / Q-105）。 */
const STAT_IMMUNITIES_HEADER_ICON = printSourceIcon(
  "extension/cove/raw/hero_stat.json:hero_stat:cove:man-at-arms:p001:front:7",
);

const coveAttributesSchema = z.strictObject({
  rawId: z.string().regex(/^hero_stat:cove:(flagellant|man-at-arms):p00[12]$/),
  face: z.enum(["front", "back"]),
  name: z.enum(["FLAGELLANT", "MAN-AT-ARMS"]),
  level: levelSchema,
  life: z.int().positive(),
  dodge: z.int().nonnegative(),
  speed: z.int().nonnegative(),
});

/** R-105、R-215：Cove 六面 STAT 的速度按移动栏鞋印计数。 */
const approvedCoveHeroStatsRows: readonly HeroAttributeApprovalRow[] = [
  ["hero_stat:cove:flagellant:p001", "front", "FLAGELLANT", 1, 12, 2, 2],
  ["hero_stat:cove:flagellant:p001", "back", "FLAGELLANT", 2, 16, 3, 3],
  ["hero_stat:cove:flagellant:p002", "front", "FLAGELLANT", 3, 22, 3, 3],
  ["hero_stat:cove:man-at-arms:p001", "front", "MAN-AT-ARMS", 1, 16, 1, 1],
  ["hero_stat:cove:man-at-arms:p001", "back", "MAN-AT-ARMS", 2, 22, 2, 1],
  ["hero_stat:cove:man-at-arms:p002", "front", "MAN-AT-ARMS", 3, 28, 3, 2],
];
export const approvedCoveHeroStats = approvedCoveHeroStatsRows.map(
  ([rawId, face, name, level, life, dodge, speed, attributeIcons]) => ({
    ...coveAttributesSchema.parse({ rawId, face, name, level, life, dodge, speed }),
    ...(attributeIcons === undefined ? {} : { attributeIcons }),
  }),
);

/** Cove 英雄属性的规则语义（与技能 rules 同一命名空间）。 */
const coveHeroStatRulesSchema = z.strictObject({
  higherConditionDefence: higherHeroDefenceSchema.optional(),
});

export const coveHeroStatCardSchema = coveAttributesSchema
  .extend({
    id: z.string().regex(/^hero_stat:cove:(flagellant|man-at-arms):p00[12]:(front|back)$/),
    source: z.strictObject({
      file: z.enum([STAT_FRONT, STAT_BACK]),
      page: z.int().positive(),
    }),
    attributesVerified: z.literal(true),
    approval: z.literal("kyries_review_2026-10-24"),
    /** 规则语义（新命名空间）：只放引擎要执行的解释，不放印刷原文。 */
    rules: coveHeroStatRulesSchema.optional(),
    lines: z.array(z.string()),
    icons: z.array(normalizedIconSchema),
    verification: verificationSchema,
  })
  .strict()
  .superRefine((card, ctx) => {
    if (card.rules?.higherConditionDefence && !readHigherHeroDefence(card))
      ctx.addIssue({ code: "custom", message: "英雄防御超出逐卡核准（R-215）" });
  });

export type CoveHeroStatCard = z.infer<typeof coveHeroStatCardSchema>;

export function buildCoveHeroStats(
  raw: RawFile,
  dictionary: IconDictionary,
  approved: readonly (typeof approvedCoveHeroStats)[number][] = approvedCoveHeroStats,
): CoveHeroStatCard[] {
  if (raw.category !== "hero_stat") throw new Error("Cove 英雄属性来源类别错误");
  const dictionaryLookup = createIconLookup(dictionary);
  const cards = approved.map(({ attributeIcons, ...entry }) => {
    const attributes = coveAttributesSchema.parse(entry);
    const sources = raw.cards.filter((card) => card.id === attributes.rawId);
    if (sources.length !== 1) throw new Error(`Cove 获批 raw id 必须唯一存在：${attributes.rawId}`);
    const source = sources[0]!;
    const face = source.faces[attributes.face];
    const expectedFile = attributes.face === "front" ? STAT_FRONT : STAT_BACK;
    if (
      !face ||
      face.file !== expectedFile ||
      source.pages.length !== 1 ||
      !face.spans.some((span) => span.t === attributes.name) ||
      !face.spans.some((span) => span.t === ["I", "II", "III"][attributes.level - 1])
    )
      throw new Error(`Cove 获批属性来源身份漂移：${attributes.rawId}:${attributes.face}`);
    const lookup = reviewedHeroAttributeLookup(face, dictionaryLookup, attributeIcons);
    assertPrintedHeroAttributes(face, lookup, attributes);
    const hamletLine = face.lines.findIndex((line) => line.text.startsWith("Hamlet Skill:"));
    const attributeLines = hamletLine < 0 ? face.lines : face.lines.slice(0, hamletLine);
    const reasons = new Set<string>();
    resolveLines(
      attributeLines
        .map((line) => line.text)
        .filter((line) => !line.includes("Resistances        Immunities")),
      lookup,
      reasons,
    );
    const icons = face.icons
      .filter((placement) => !placement.decor)
      .map((placement) => {
        const icon = lookup.resolve(placement.iconId);
        if (placement.iconId !== STAT_IMMUNITIES_HEADER_ICON) noteIcon(icon, reasons);
        return { ...icon, bbox: placement.bbox };
      });
    const higherDefence = buildHigherHeroDefence(
      `${attributes.rawId}:${attributes.face}`,
      face,
      lookup,
    );
    return coveHeroStatCardSchema.parse({
      ...attributes,
      id: `${attributes.rawId}:${attributes.face}`,
      source: { file: face.file, page: face.page },
      attributesVerified: true,
      approval: "kyries_review_2026-10-24",
      ...(higherDefence ? { rules: { higherConditionDefence: higherDefence } } : {}),
      lines: face.lines.map((line) => line.text),
      icons: icons.map((entry) => {
        const { bbox, ...icon } = entry;
        void bbox;
        return icon;
      }),
      verification: finishVerification(reasons),
    });
  });
  return cards.map((card) =>
    withHeroStatRules({
      ...card,
      id: heroStatId(card.name, card.level, card.face),
    }),
  );
}
