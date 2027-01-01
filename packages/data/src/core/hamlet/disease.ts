import { sameJsonValue } from "../../shared/stable-json";
import { z } from "zod";
import { normalizedIconSchema, segmentSchema, verificationSchema } from "../../shared/schema";
import { approvedDiseases } from "./disease-rules";

export const DISEASE_FRONT = "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_44x68_Disease_FRONT.pdf";
export const DISEASE_BACK = "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_44x68_Disease_BACK.pdf";
const effectSchema = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("status"),
    kind: z.enum(["bleed", "blight"]),
    amount: z.literal(1),
    duration: z.union([z.literal(2), z.literal(4)]),
  }),
  z.strictObject({
    type: z.literal("wounds"),
    amount: z.union([z.literal(1), z.literal(2)]),
    perHeroLevel: z.boolean(),
  }),
  z.strictObject({ type: z.literal("stress"), amount: z.union([z.literal(1), z.literal(2)]) }),
  z.strictObject({ type: z.literal("discardFood"), count: z.literal(1), ifAny: z.literal(true) }),
  z.strictObject({ type: z.literal("virtueChance"), amount: z.literal(-1) }),
]);
export const diseaseRuleSchema = z.strictObject({
  trigger: z.enum([
    "bleedToApply",
    "blightToApply",
    "foodConsumed",
    "resolveTested",
    "moveAction",
    "damageTaken",
    "shuffled",
    "stressSuffered",
    "rubbleResolved",
    "hungerResolved",
  ]),
  effects: z.array(effectSchema).min(1),
});
export type DiseaseRule = z.infer<typeof diseaseRuleSchema>;
export const diseaseCardSchema = z
  .strictObject({
    id: z.string().regex(/^disease:p\d{3}$/),
    name: z.string(),
    copies: z.literal(1),
    source: z.strictObject({
      front: z.literal(DISEASE_FRONT),
      back: z.literal(DISEASE_BACK),
      page: z.int().min(1).max(11),
    }),
    lines: z.array(z.array(segmentSchema)),
    icons: z.array(normalizedIconSchema),
    verification: verificationSchema,
    rule: diseaseRuleSchema,
  })
  .superRefine((card, ctx) => {
    const icons = [
      ...card.icons,
      ...card.lines.flat().flatMap((s) => (s.type === "icon" ? [s.icon] : [])),
    ];
    if (
      card.verification.unverified !== card.verification.reasons.length > 0 ||
      icons.some(
        (i) => i.naming === "unverified" && !card.verification.reasons.includes("unverified_icon"),
      )
    )
      ctx.addIssue({
        code: "custom",
        message: "疾病未知图标须保留未验证原因，官方明文不升级卡面图标",
      });
    const expected = approvedDiseases[card.source.page - 1];
    if (
      card.id !== `disease:p${String(card.source.page).padStart(3, "0")}` ||
      !expected ||
      card.name !== expected.name ||
      !sameJsonValue(card.rule, expected.rule)
    )
      ctx.addIssue({ code: "custom", message: "疾病身份 / 印刷页 / 官方规则内容漂移" });
  });
export const diseaseFileSchema = z
  .strictObject({
    schema: z.literal("ddbg-disease-v0"),
    category: z.literal("disease"),
    sources: z.strictObject({
      raw: z.literal("extract/corebox/raw/disease.json"),
      dictionary: z.literal("dictionary/icon-effects.json"),
      rules: z.literal("DD_EN_COREBOX_RULES.pdf"),
    }),
    cards: z.array(diseaseCardSchema).length(11),
  })
  .superRefine((file, ctx) => {
    if (new Set(file.cards.map((c) => c.id)).size !== 11)
      ctx.addIssue({ code: "custom", message: "疾病牌必须为 11 张唯一实体牌" });
  });
export type DiseaseCard = z.infer<typeof diseaseCardSchema>;
export type DiseaseFile = z.infer<typeof diseaseFileSchema>;
