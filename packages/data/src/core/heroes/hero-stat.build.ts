import {
  assertPrintedHeroAttributes,
  reviewedHeroAttributeLookup,
} from "./hero-attribute-print.build";
import { z } from "zod";
import type { RawFile } from "../../shared/extract/raw";
import { normalizedIconSchema, verificationSchema } from "../../shared/schema";
import { createIconLookup, finishVerification, noteIcon, resolveLines } from "../../shared/icons";
import type { IconDictionary } from "../../shared/dictionary/schema";
import { buildHigherHeroDefence } from "./hero-higher-defence.build";
import { readHigherHeroDefence } from "./hero-higher-defence";
import { heroStatId } from "./hero-registry";
import { withHeroStatRules } from "../../shared/rules";
import {
  approvedHeroConditionDefences,
  approvedHeroStats,
  coreHeroStatAttributesSchema,
  heroStatRulesSchema,
} from "./hero-stat";

const FRONT = "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_100x180_Hero_STAT_FRONT.pdf";
const BACK = "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_100x180_Hero_STAT_BACK.pdf";

const laterHeroApprovals: Readonly<
  Record<
    string,
    | "kyries_review_2026-10-16"
    | "kyries_review_2026-10-17"
    | "kyries_review_2026-10-18"
    | "kyries_review_2026-10-24"
  >
> = {
  "BOUNTY HUNTER": "kyries_review_2026-10-16",
  "PLAGUE DOCTOR": "kyries_review_2026-10-17",
  "GRAVE ROBBER": "kyries_review_2026-10-18",
  OCCULTIST: "kyries_review_2026-10-18",
  JESTER: "kyries_review_2026-10-24",
  ARBALEST: "kyries_review_2026-10-24",
  ABOMINATION: "kyries_review_2026-10-24",
};

export const normalizedHeroStatCardSchema = coreHeroStatAttributesSchema
  .extend({
    id: z.string().min(1),
    source: z.strictObject({ file: z.enum([FRONT, BACK]), page: z.int().positive() }),
    attributesVerified: z.literal(true),
    approval: z.enum([
      "kyries_review_2026-10-10",
      "kyries_review_2026-10-16",
      "kyries_review_2026-10-17",
      "kyries_review_2026-10-18",
      "kyries_review_2026-10-24",
    ]),
    /** 规则语义（新命名空间）：只放引擎要执行的解释，不放印刷原文。 */
    rules: heroStatRulesSchema.optional(),
    /** 其他卡面文字只保留，不解释村庄效果、抗性或免疫。 */
    lines: z.array(z.string()),
    icons: z.array(normalizedIconSchema),
    verification: verificationSchema,
  })
  .superRefine((card, ctx) => {
    const reviewed = approvedHeroStats.find(
      (s) => laterHeroApprovals[s.name] && `${s.rawId}:${s.face}` === card.id,
    );
    if (
      laterHeroApprovals[card.name] ||
      Object.values(laterHeroApprovals).some((date) => date === card.approval) ||
      reviewed
    ) {
      if (
        !reviewed ||
        card.approval !== laterHeroApprovals[reviewed.name] ||
        coreHeroStatAttributesSchema.keyof().options.some((key) => card[key] !== reviewed[key])
      )
        ctx.addIssue({ code: "custom", message: "英雄属性超出三面限定审批（R-088/R-094/R-095）" });
    }
    if (card.rules?.higherConditionDefence && !readHigherHeroDefence(card))
      ctx.addIssue({ code: "custom", message: "高等级英雄防御超出限定审批（R-081/R-088/R-095）" });
    if (card.rules?.conditionDefence) {
      const expected = approvedHeroConditionDefences[card.id];
      if (
        !expected ||
        card.face !== "front" ||
        card.level !== 1 ||
        card.name !== expected.name ||
        card.rules.conditionDefence.resistances[0] !== expected.kind ||
        card.rules.conditionDefence.approval !==
          (laterHeroApprovals[expected.name] ?? "kyries_review_2026-10-12")
      )
        ctx.addIssue({ code: "custom", message: "英雄条件防御超出 I 级限定审批" });
    }
    if (
      card.id !== `${card.rawId}:${card.face}` ||
      card.source.file !== (card.face === "front" ? FRONT : BACK) ||
      card.source.page !== Number(card.rawId.slice(-3))
    )
      ctx.addIssue({ code: "custom", message: "英雄属性身份 / 文件 / 页码不一致" });
    if (
      card.verification.unverified !== card.verification.reasons.length > 0 ||
      card.icons.some(
        (icon) =>
          icon.naming === "unverified" &&
          !card.verification.reasons.includes(`icon:${icon.iconId}`),
      )
    )
      ctx.addIssue({ code: "custom", message: "未确认图标必须保留整卡未验证原因（R-048）" });
  });

export type NormalizedHeroStatCard = z.infer<typeof normalizedHeroStatCardSchema>;

const coreHeroStatFileSchema = z
  .strictObject({
    schema: z.literal("ddbg-normalized-v0"),
    dictionary_version: z.literal("1.8"),
    category: z.literal("hero_stat"),
    sources: z.strictObject({
      parsed: z.null(),
      raw: z.literal("extract/corebox/raw/hero_stat.json"),
      dictionary: z.literal("dictionary/icon-dictionary-v1.8.json"),
    }),
    cards: z.array(normalizedHeroStatCardSchema),
  })
  .superRefine((file, ctx) => {
    if (new Set(file.cards.map((card) => card.id)).size !== file.cards.length)
      ctx.addIssue({ code: "custom", message: "英雄属性 raw id + face 重复" });
  });

/** 获批属性单独入库，其他图标仍由词典决定验证状态；纯函数，不修改 raw / 词典。 */
export function buildHeroStats(
  raw: RawFile,
  dictionary: IconDictionary,
  approved: readonly (typeof approvedHeroStats)[number][] = approvedHeroStats,
): z.infer<typeof coreHeroStatFileSchema> {
  if (raw.category !== "hero_stat" || raw.kind !== "card") throw new Error("英雄属性来源类别错误");
  const dictionaryLookup = createIconLookup(dictionary);
  const cards = approved.map(({ attributeIcons, ...entry }) => {
    const attributes = coreHeroStatAttributesSchema.parse(entry);
    const sources = raw.cards.filter((card) => card.id === attributes.rawId);
    if (sources.length !== 1) throw new Error("获批英雄 raw id 必须唯一存在");
    const source = sources[0]!;
    const face = source.faces[attributes.face];
    const expectedFile = attributes.face === "front" ? FRONT : BACK;
    if (
      source.source_set !== "base" ||
      !face ||
      face.file !== expectedFile ||
      source.pages.length !== 1 ||
      face.page !== source.pages[0] ||
      face.page !== Number(attributes.rawId.slice(-3)) ||
      !face.spans.some((span) => span.t === attributes.name) ||
      !face.spans.some((span) => span.t === ["I", "II", "III"][attributes.level - 1])
    )
      throw new Error("获批英雄属性来源身份漂移 / 卡背不可入库");
    const lookup = reviewedHeroAttributeLookup(face, dictionaryLookup, attributeIcons);
    assertPrintedHeroAttributes(face, lookup, attributes);
    const reasons = new Set<string>();
    resolveLines(
      face.lines.map((line) => line.text),
      lookup,
      reasons,
    );
    const icons = face.icons
      .filter((placement) => !placement.decor)
      .map((placement) => {
        const icon = lookup.resolve(placement.iconId);
        noteIcon(icon, reasons);
        return icon;
      });
    const defence = approvedHeroConditionDefences[`${attributes.rawId}:${attributes.face}`];
    const defenceKey =
      defence?.kind ?? (attributes.name === "ARBALEST" ? "shuffle_resist" : undefined);
    const buffReviewed =
      attributes.level === 1 && attributes.face === "front" && defenceKey !== undefined;
    if (buffReviewed) {
      const lines = face.lines.map((line) => line.text);
      const start = lines.indexOf("Resistances        Immunities");
      const end = lines.findIndex((line) => line.startsWith("Hamlet Skill:"));
      if (start < 0 || end !== start + 2) throw new Error("已复核 Buff 抗性 / 免疫框漂移（R-048）");
      const label = face.spans.filter((s) => s.t === "Resistances        Immunities");
      const hamlet = face.spans.filter((s) => s.t === "Hamlet Skill:");
      if (label.length !== 1 || hamlet.length !== 1) throw new Error("条件防御完整框定位不唯一");
      const [left, , right, bottom] = label[0]!.bbox;
      const frameIcons = face.icons.filter(
        (i) =>
          !i.decor &&
          (i.bbox[0] + i.bbox[2]) / 2 >= left &&
          (i.bbox[0] + i.bbox[2]) / 2 <= right &&
          (i.bbox[1] + i.bbox[3]) / 2 > bottom &&
          (i.bbox[1] + i.bbox[3]) / 2 < hamlet[0]!.bbox[1],
      );
      if (
        frameIcons.length !== 1 ||
        (frameIcons[0]!.bbox[0] + frameIcons[0]!.bbox[2]) / 2 >= (left + right) / 2
      )
        throw new Error("条件防御抗性 / 空免疫完整框漂移（R-048）");
      const { iconId } = frameIcons[0]!;
      const icon = lookup.resolve(iconId);
      const confirmed =
        icon.key === defenceKey &&
        (icon.naming === "confirmed" || icon.naming === "confirmed_rulebook");
      const matches =
        defence?.iconPosition === undefined
          ? confirmed
          : frameIcons[0] === face.icons[defence.iconPosition] &&
            (icon.naming === "unverified" || confirmed);
      if (!matches || lines[start + 1] !== `{icon:${iconId}}`)
        throw new Error("已复核 Buff 抗性 / 免疫框漂移（R-048）");
    }
    const higher = buildHigherHeroDefence(`${attributes.rawId}:${attributes.face}`, face, lookup);
    const rules = {
      ...(higher ? { higherConditionDefence: higher } : {}),
      ...(buffReviewed
        ? { buffDefence: { resistant: false, immune: false, source: "print_front" as const } }
        : {}),
      ...(defence && buffReviewed
        ? {
            conditionDefence: {
              resistances: [defence.kind] as const,
              immunities: [] as const,
              source: "print_front" as const,
              approval: laterHeroApprovals[attributes.name] ?? "kyries_review_2026-10-12",
            },
          }
        : {}),
    };
    return normalizedHeroStatCardSchema.parse({
      ...attributes,
      id: `${attributes.rawId}:${attributes.face}`,
      source: { file: face.file, page: face.page },
      attributesVerified: true,
      approval: laterHeroApprovals[attributes.name] ?? "kyries_review_2026-10-10",
      ...(Object.keys(rules).length ? { rules } : {}),
      lines: face.lines.map((line) => line.text),
      icons,
      verification: finishVerification(reasons),
    });
  });
  const file = coreHeroStatFileSchema.parse({
    schema: "ddbg-normalized-v0",
    dictionary_version: "1.8",
    category: "hero_stat",
    sources: {
      parsed: null,
      raw: "extract/corebox/raw/hero_stat.json",
      dictionary: "dictionary/icon-dictionary-v1.8.json",
    },
    cards,
  });
  return {
    ...file,
    cards: file.cards.map((card) =>
      withHeroStatRules({ ...card, id: heroStatId(card.name, card.level, card.face) }),
    ),
  };
}
