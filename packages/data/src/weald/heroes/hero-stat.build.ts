import {
  assertPrintedHeroAttributes,
  assertPrintedHeroResistance,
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
import { normalizedIconSchema, verificationSchema } from "../../shared/schema";
import { buildHigherHeroDefence } from "../../core/heroes/hero-higher-defence.build";
import {
  higherHeroDefenceSchema,
  readHigherHeroDefence,
} from "../../core/heroes/hero-higher-defence";
import { heroStatId } from "../../core/heroes/hero-registry";
import { withHeroStatRules } from "../../shared/rules";

const STAT_FRONT =
  "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_06_EN_WEALD/DD_EN_WEALD_CARDS_100x180_Hero_STAT_FRONT.pdf";
const STAT_BACK =
  "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_06_EN_WEALD/DD_EN_WEALD_CARDS_100x180_Hero_STAT_BACK.pdf";

/** TDH 免疫栏标题装饰；不入词典，不参与 STAT 核实。 */
const wealdAttributesSchema = z.strictObject({
  rawId: z.string().regex(/^hero_stat:weald:(houndmaster|shieldbreaker):p00[12]$/),
  face: z.enum(["front", "back"]),
  name: z.enum(["HOUNDMASTER", "SHIELDBREAKER"]),
  level: levelSchema,
  life: z.int().positive(),
  dodge: z.int().nonnegative(),
  speed: z.int().nonnegative(),
});

/** Weald 六面 STAT（Weald 包 p1–4；几何自 TDH p32–35）。 */
const approvedWealdHeroStatsRows: readonly HeroAttributeApprovalRow[] = [
  ["hero_stat:weald:houndmaster:p001", "front", "HOUNDMASTER", 1, 11, 1, 2],
  ["hero_stat:weald:houndmaster:p001", "back", "HOUNDMASTER", 2, 15, 2, 2],
  ["hero_stat:weald:houndmaster:p002", "front", "HOUNDMASTER", 3, 19, 3, 2],
  ["hero_stat:weald:shieldbreaker:p001", "front", "SHIELDBREAKER", 1, 11, 1, 2],
  ["hero_stat:weald:shieldbreaker:p001", "back", "SHIELDBREAKER", 2, 15, 2, 2],
  ["hero_stat:weald:shieldbreaker:p002", "front", "SHIELDBREAKER", 3, 19, 3, 3],
];
export const approvedWealdHeroStats = approvedWealdHeroStatsRows.map(
  ([rawId, face, name, level, life, dodge, speed, attributeIcons]) => ({
    ...wealdAttributesSchema.parse({ rawId, face, name, level, life, dodge, speed }),
    ...(attributeIcons === undefined ? {} : { attributeIcons }),
  }),
);

export const approvedWealdConditionDefences: Readonly<
  Record<string, { name: string; kind: "stun" | "bleed" | "blight" | "debuff" }>
> = {
  "hero_stat:weald:houndmaster:p001:front": {
    name: "HOUNDMASTER",
    kind: "stun",
  },
  "hero_stat:weald:shieldbreaker:p001:front": {
    name: "SHIELDBREAKER",
    kind: "stun",
  },
};

const wealdConditionDefenceSchema = z.strictObject({
  resistances: z.array(z.enum(["stun", "bleed", "blight", "debuff"])).length(1),
  immunities: z.array(z.never()).length(0),
  source: z.literal("print_front"),
});

/** Weald 英雄属性的规则语义（与技能 rules 同一命名空间）。 */
const wealdHeroStatRulesSchema = z.strictObject({
  conditionDefence: wealdConditionDefenceSchema.optional(),
  higherConditionDefence: higherHeroDefenceSchema.optional(),
});

export const wealdHeroStatCardSchema = wealdAttributesSchema
  .extend({
    id: z.string().regex(/^hero_stat:weald:(houndmaster|shieldbreaker):p00[12]:(front|back)$/),
    source: z.strictObject({
      file: z.enum([STAT_FRONT, STAT_BACK]),
      page: z.int().positive(),
    }),
    attributesVerified: z.literal(true),
    /** 规则语义（新命名空间）：只放引擎要执行的解释，不放印刷原文。 */
    rules: wealdHeroStatRulesSchema.optional(),
    lines: z.array(z.string()),
    icons: z.array(normalizedIconSchema),
    verification: verificationSchema,
  })
  .superRefine((card, ctx) => {
    if (card.rules?.higherConditionDefence && !readHigherHeroDefence(card))
      ctx.addIssue({ code: "custom", message: "英雄防御超出逐卡核准" });
    const defence = approvedWealdConditionDefences[card.id];
    if (defence) {
      if (
        card.face !== "front" ||
        card.level !== 1 ||
        card.name !== defence.name ||
        !card.rules?.conditionDefence ||
        card.rules.conditionDefence.resistances[0] !== defence.kind
      )
        ctx.addIssue({ code: "custom", message: "Weald I 级条件防御与核准记录不一致" });
    }
  });

export type WealdHeroStatCard = z.infer<typeof wealdHeroStatCardSchema>;

export function buildWealdHeroStats(
  raw: RawFile,
  dictionaryLookup: IconLookup = createGlyphLookup(),
  approved: readonly (typeof approvedWealdHeroStats)[number][] = approvedWealdHeroStats,
): WealdHeroStatCard[] {
  if (raw.category !== "hero_stat") throw new Error("Weald 英雄属性来源类别错误");
  const cards = approved.map(({ attributeIcons, ...entry }) => {
    const attributes = wealdAttributesSchema.parse(entry);
    const sources = raw.cards.filter((card) => card.id === attributes.rawId);
    if (sources.length !== 1)
      throw new Error(`Weald 获批 raw id 必须唯一存在：${attributes.rawId}`);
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
      throw new Error(`Weald 获批属性来源身份漂移：${attributes.rawId}:${attributes.face}`);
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
    const defence = approvedWealdConditionDefences[`${attributes.rawId}:${attributes.face}`];
    if (defence) assertPrintedHeroResistance(face, lookup, defence.kind);
    const higherDefence = buildHigherHeroDefence(
      `${attributes.rawId}:${attributes.face}`,
      face,
      lookup,
    );
    const rules = {
      ...(defence
        ? {
            conditionDefence: {
              resistances: [defence.kind] as const,
              immunities: [] as const,
              source: "print_front" as const,
            },
          }
        : {}),
      ...(higherDefence ? { higherConditionDefence: higherDefence } : {}),
    };
    return wealdHeroStatCardSchema.parse({
      ...attributes,
      id: `${attributes.rawId}:${attributes.face}`,
      source: { file: face.file, page: face.page },
      attributesVerified: true,
      ...(Object.keys(rules).length ? { rules } : {}),
      lines: renderSemanticLines(
        face.lines.map((line) => line.text),
        renderLookup,
      ),
      icons,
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
