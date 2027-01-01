import {
  assertPrintedHeroAttributes,
  heroDefenceSeparator,
  reviewedHeroAttributeLookup,
  type HeroAttributeApprovalRow,
} from "../../core/heroes/hero-attribute-print.build";
import { z } from "zod";
import type { RawFile } from "../../shared/extract/raw";
import { levelSchema } from "../../shared/extract/common";
import {
  createGlyphLookup,
  finishVerification,
  noteIcon,
  publishIcons,
  renderSemanticLines,
  resolveLines,
  type IconLookup,
} from "../../shared/icons";
import { buildHigherHeroDefence } from "../../core/heroes/hero-higher-defence.build";
import { canonicalHeroStatCardSchema, heroStatRulesSchema } from "../../core/heroes/hero-stat";
import { heroStatId } from "../../core/heroes/hero-registry";
import { withHeroStatRules } from "../../shared/rules";

const STAT_FRONT =
  "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_05_EN_COVE/DD_EN_COVE_CARDS_100x180_Hero_STAT_FRONT.pdf";
const STAT_BACK =
  "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_05_EN_COVE/DD_EN_COVE_CARDS_100x180_Hero_STAT_BACK.pdf";

/** TDH 免疫栏标题装饰；不入词典，不参与 STAT 核实。 */
const coveAttributesSchema = z.strictObject({
  rawId: z.string().regex(/^hero_stat:cove:(flagellant|man-at-arms):p00[12]$/),
  face: z.enum(["front", "back"]),
  name: z.enum(["FLAGELLANT", "MAN-AT-ARMS"]),
  level: levelSchema,
  life: z.int().positive(),
  dodge: z.int().nonnegative(),
  speed: z.int().nonnegative(),
});

/** Cove 六面 STAT 的速度按移动栏鞋印计数。 */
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

export const coveHeroStatCardSchema = canonicalHeroStatCardSchema.safeExtend({
  ...coveAttributesSchema.shape,
  source: z.strictObject({ file: z.enum([STAT_FRONT, STAT_BACK]), page: z.int().positive() }),
  rules: heroStatRulesSchema.pick({ higherConditionDefence: true }).optional(),
});

export type CoveHeroStatCard = z.infer<typeof coveHeroStatCardSchema>;

export function buildCoveHeroStats(
  raw: RawFile,
  dictionaryLookup: IconLookup = createGlyphLookup(),
  approved: readonly (typeof approvedCoveHeroStats)[number][] = approvedCoveHeroStats,
): CoveHeroStatCard[] {
  if (raw.category !== "hero_stat") throw new Error("Cove 英雄属性来源类别错误");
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
    const separator = heroDefenceSeparator(face);
    const renderLookup: IconLookup = separator
      ? {
          resolve: (iconId) =>
            iconId === separator.iconId
              ? { iconId, key: "decor", naming: "confirmed", artIgnore: true }
              : lookup.resolve(iconId),
        }
      : lookup;
    const icons = publishIcons(
      face.icons
        .filter((placement) => !placement.decor && placement !== separator)
        .map((placement) => {
          const icon = lookup.resolve(placement.iconId);
          noteIcon(icon, reasons);
          return icon;
        }),
    );
    const id = heroStatId(attributes.name, attributes.level, attributes.face);
    const higherDefence = buildHigherHeroDefence(id, face, lookup);
    return coveHeroStatCardSchema.parse({
      ...attributes,
      id,
      source: { file: face.file, page: face.page },
      attributesVerified: true,
      ...(higherDefence ? { rules: { higherConditionDefence: higherDefence } } : {}),
      lines: renderSemanticLines(
        face.lines.map((line) => line.text),
        renderLookup,
      ),
      icons,
      verification: finishVerification(reasons),
    });
  });
  return cards.map(withHeroStatRules);
}
