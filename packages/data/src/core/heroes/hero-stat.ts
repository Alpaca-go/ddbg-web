import type { HeroAttributeApprovalRow } from "./hero-attribute-print.build";
import { z } from "zod";
import { levelSchema } from "../../shared/extract/common";
import { normalizedIconSchema, verificationSchema } from "../../shared/schema";
import { higherHeroDefenceSchema, readHigherHeroDefence } from "./hero-higher-defence";
import { heroStatId, isHeroName } from "./hero-registry";
import { heroStatSourcesSchema } from "./hero-sources";

/** 属性构建与运行时共用同一份 I 级单项抗性核准记录。 */
export const approvedHeroConditionDefences: Readonly<
  Record<
    string,
    { name: string; iconPosition?: number; kind: "stun" | "bleed" | "blight" | "debuff" }
  >
> = {
  "hero_stat:core:h01:p001:front": { name: "CRUSADER", kind: "stun" },
  "hero_stat:core:h02:p003:front": {
    name: "HELLION",
    iconPosition: 9,
    kind: "bleed",
  },
  "hero_stat:core:h04:p007:front": { name: "HIGHWAYMAN", kind: "stun" },
  "hero_stat:core:h05:p009:front": {
    name: "VESTAL",
    iconPosition: 8,
    kind: "bleed",
  },
  "hero_stat:core:h03:p005:front": { name: "BOUNTY HUNTER", kind: "stun" },
  "hero_stat:core:h07:p013:front": {
    name: "PLAGUE DOCTOR",
    kind: "blight",
  },
  "hero_stat:core:h09:p017:front": {
    name: "GRAVE ROBBER",
    kind: "blight",
  },
  "hero_stat:core:h10:p019:front": {
    name: "OCCULTIST",
    iconPosition: 9,
    kind: "debuff",
  },
  "hero_stat:core:h06:p011:front": {
    name: "JESTER",
    iconPosition: 10,
    kind: "debuff",
  },
  "hero_stat:core:h11:p021:front": { name: "ABOMINATION", kind: "blight" },
  "hero_stat:weald:h16:p032:front": { name: "SHIELDBREAKER", kind: "stun" },
  "hero_stat:weald:h17:p034:front": { name: "HOUNDMASTER", kind: "stun" },
};
export const heroConditionDefenceSchema = z.strictObject({
  resistances: z.array(z.enum(["stun", "bleed", "blight", "debuff"])).length(1),
  immunities: z.array(z.never()).length(0),
  source: z.literal("print_front"),
});
export type HeroConditionDefence = z.infer<typeof heroConditionDefenceSchema>;

/** 全英雄属性的规则语义。 */
export const heroStatRulesSchema = z.strictObject({
  buffDefence: z
    .strictObject({
      resistant: z.boolean(),
      immune: z.boolean(),
      source: z.literal("print_front"),
    })
    .optional(),
  conditionDefence: heroConditionDefenceSchema.optional(),
  higherConditionDefence: higherHeroDefenceSchema.optional(),
});
export const coreHeroStatAttributesSchema = z.strictObject({
  rawId: z.string().regex(/^hero_stat:p\d{3}$/),
  face: z.enum(["front", "back"]),
  name: z.string().min(1),
  level: levelSchema,
  life: z.int().positive(),
  dodge: z.int().nonnegative(),
  speed: z.int().nonnegative(),
});

/** 原四英雄赏金猎人瘟疫医生盗墓者/神秘学者分批获批，不外推同名卡。 */
const approvedHeroStatsRows: readonly HeroAttributeApprovalRow[] = [
  ["hero_stat:p001", "front", "CRUSADER", 1, 17, 0, 1],
  ["hero_stat:p001", "back", "CRUSADER", 2, 24, 1, 1],
  ["hero_stat:p002", "front", "CRUSADER", 3, 32, 2, 1],
  ["hero_stat:p003", "front", "HELLION", 1, 14, 1, 2],
  ["hero_stat:p003", "back", "HELLION", 2, 18, 2, 2],
  ["hero_stat:p004", "front", "HELLION", 3, 24, 3, 2],
  ["hero_stat:p007", "front", "HIGHWAYMAN", 1, 12, 1, 2],
  ["hero_stat:p007", "back", "HIGHWAYMAN", 2, 17, 2, 2],
  ["hero_stat:p008", "front", "HIGHWAYMAN", 3, 22, 3, 3],
  ["hero_stat:p009", "front", "VESTAL", 1, 12, 0, 1],
  ["hero_stat:p009", "back", "VESTAL", 2, 17, 1, 1],
  ["hero_stat:p010", "front", "VESTAL", 3, 22, 2, 2],
  ["hero_stat:p005", "front", "BOUNTY HUNTER", 1, 14, 1, 2],
  ["hero_stat:p005", "back", "BOUNTY HUNTER", 2, 18, 2, 2],
  ["hero_stat:p006", "front", "BOUNTY HUNTER", 3, 23, 3, 2],
  ["hero_stat:p013", "front", "PLAGUE DOCTOR", 1, 11, 0, 3],
  ["hero_stat:p013", "back", "PLAGUE DOCTOR", 2, 15, 1, 3],
  ["hero_stat:p014", "front", "PLAGUE DOCTOR", 3, 19, 2, 3],
  ["hero_stat:p017", "front", "GRAVE ROBBER", 1, 11, 1, 3],
  ["hero_stat:p017", "back", "GRAVE ROBBER", 2, 15, 2, 3],
  ["hero_stat:p018", "front", "GRAVE ROBBER", 3, 19, 3, 3],
  ["hero_stat:p019", "front", "OCCULTIST", 1, 10, 1, 2],
  ["hero_stat:p019", "back", "OCCULTIST", 2, 14, 2, 2],
  ["hero_stat:p020", "front", "OCCULTIST", 3, 18, 3, 3],
  ["hero_stat:p011", "front", "JESTER", 1, 10, 2, 3],
  ["hero_stat:p011", "back", "JESTER", 2, 14, 3, 3],
  ["hero_stat:p012", "front", "JESTER", 3, 18, 4, 3],
  ["hero_stat:p015", "front", "ARBALEST", 1, 14, 0, 1],
  ["hero_stat:p015", "back", "ARBALEST", 2, 19, 1, 1],
  ["hero_stat:p016", "front", "ARBALEST", 3, 24, 2, 2],
  ["hero_stat:p021", "front", "ABOMINATION", 1, 13, 1, 2],
  ["hero_stat:p022", "front", "ABOMINATION", 2, 18, 2, 3],
  ["hero_stat:p023", "front", "ABOMINATION", 3, 23, 3, 3],
];
export const approvedHeroStats = approvedHeroStatsRows.map(
  ([rawId, face, name, level, life, dodge, speed, attributeIcons]) => ({
    ...coreHeroStatAttributesSchema.parse({ rawId, face, name, level, life, dodge, speed }),
    ...(attributeIcons === undefined ? {} : { attributeIcons }),
  }),
);

/** 各印刷来源的构建器和发布目录按同一张属性面核对身份与防御。 */
export const canonicalHeroStatCardSchema = coreHeroStatAttributesSchema
  .extend({
    rawId: z.string().regex(/^hero_stat:(?:[a-z-]+:)*p\d{3}$/),
    id: z
      .string()
      .regex(/^hero_stat:(?:core|cove|warrens|weald|musketeer):h\d{2}:p\d{3}:(?:front|back)$/),
    source: z.strictObject({ file: z.string().min(1), page: z.int().positive() }),
    attributesVerified: z.literal(true),
    /** 规则语义（新命名空间）：只放引擎要执行的解释，不放印刷原文。 */
    rules: heroStatRulesSchema.optional(),
    lines: z.array(z.string()),
    icons: z.array(normalizedIconSchema),
    verification: verificationSchema,
  })
  .superRefine((card, ctx) => {
    const face = card.level === 2 && card.name !== "ABOMINATION" ? "back" : "front";
    if (
      !isHeroName(card.name) ||
      card.level < 1 ||
      card.level > 3 ||
      card.face !== face ||
      card.id !== heroStatId(card.name, card.level, face)
    )
      ctx.addIssue({ code: "custom", message: "英雄 STAT canonical ID 与英雄编号/等级/面不符" });
    const expected = approvedHeroConditionDefences[card.id];
    if (expected) {
      if (
        card.level !== 1 ||
        card.name !== expected.name ||
        card.rules?.conditionDefence?.resistances[0] !== expected.kind ||
        card.rules.higherConditionDefence
      )
        ctx.addIssue({ code: "custom", message: "英雄 I 级条件防御与核准记录不一致" });
    } else if (card.rules?.conditionDefence || !readHigherHeroDefence(card)) {
      ctx.addIssue({ code: "custom", message: "英雄防御超出逐卡核准" });
    }
  });

export const normalizedHeroStatFileSchema = z
  .strictObject({
    schema: z.literal("ddbg-normalized-v2"),
    category: z.literal("hero_stat"),
    sources: heroStatSourcesSchema,
    cards: z.array(canonicalHeroStatCardSchema),
  })
  .superRefine((file, ctx) => {
    if (
      new Set(file.cards.map((card) => card.id)).size !== file.cards.length ||
      new Set(file.cards.map((card) => `${card.rawId}:${card.face}`)).size !== file.cards.length
    )
      ctx.addIssue({ code: "custom", message: "英雄属性 canonical ID 或 rawId + face 重复" });
  });

export type NormalizedHeroStatFile = z.infer<typeof normalizedHeroStatFileSchema>;
