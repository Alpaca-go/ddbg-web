import { z } from "zod";
import { CONTENT_PACK_IDS } from "../content-packs";

const EXPANSION_CURIO_PACKS = CONTENT_PACK_IDS.filter((pack) => pack !== "core").join("|");
const CURIO_ID_PATTERN = new RegExp(`^curio:(?:(?:${EXPANSION_CURIO_PACKS}):)?p\\d{3}$`);

export const CURIO_FRONT = "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_63x88_CURIO_FRONT_V2.pdf";
export const CURIO_BACK = "02_DD_CARDS_COREBOX/DD_EN_COREBOX_CARDS_63x88_CURIO_BACK.pdf";
export const WEALD_CURIO_FRONT =
  "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_06_EN_WEALD/DD_EN_WEALD_CARDS_63x88_CURIO_FRONT.pdf";
export const WEALD_CURIO_BACK =
  "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_06_EN_WEALD/DD_EN_WEALD_CARDS_63x88_CURIO_BACK.pdf";
export const COVE_CURIO_FRONT =
  "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_05_EN_COVE/DD_EN_COVE_CARDS_63x88_CURIO_FRONT.pdf";
export const COVE_CURIO_BACK =
  "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_05_EN_COVE/DD_EN_COVE_CARDS_63x88_CURIO_BACK.pdf";
export const WARRENS_CURIO_FRONT =
  "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_04_EN_WARRENS/DD_EN_WARRENS_CARDS_63x88_CURIO_FRONT.pdf";
export const WARRENS_CURIO_BACK =
  "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_04_EN_WARRENS/DD_EN_WARRENS_CARDS_63x88_CURIO_BACK.pdf";
export const curioEffectSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("stress"), amount: z.literal(1) }),
  z.strictObject({ type: z.literal("gold"), amount: z.union([z.literal(5), z.literal(10)]) }),
  z
    .strictObject({
      type: z.literal("status"),
      kind: z.enum(["bleed", "blight", "buff", "debuff"]),
      amount: z.literal(1).optional(),
      duration: z.union([z.literal(2), z.literal(3)]),
    })
    .superRefine((effect, ctx) => {
      const damage = effect.kind === "bleed" || effect.kind === "blight";
      if (
        damage
          ? effect.amount !== 1 || effect.duration !== 3
          : effect.amount !== undefined || effect.duration !== 2
      )
        ctx.addIssue({
          code: "custom",
          message: "Curio 流血 / 腐蚀为 1 · 3t，Buff / Debuff 为 2t",
        });
    }),
  z.strictObject({ type: z.literal("drawDisease"), count: z.literal(1) }),
  z.strictObject({
    type: z.literal("drawQuirk"),
    polarity: z.enum(["positive", "negative"]),
    count: z.literal(1),
  }),
  z.strictObject({ type: z.literal("drawTrinket"), count: z.literal(1) }),
  z.strictObject({ type: z.literal("rollProvision"), count: z.literal(1) }),
]);
export const curioCardSchema = z
  .strictObject({
    id: z.string().regex(CURIO_ID_PATTERN),
    name: z.string().min(1),
    text: z.string().min(1),
    copies: z.literal(1),
    source: z.union([
      z.strictObject({
        front: z.literal(CURIO_FRONT),
        back: z.literal(CURIO_BACK),
        page: z.int().min(1).max(24),
      }),
      z.strictObject({
        front: z.literal(WEALD_CURIO_FRONT),
        back: z.literal(WEALD_CURIO_BACK),
        page: z.int().min(1).max(16),
      }),
      z.strictObject({
        front: z.literal(COVE_CURIO_FRONT),
        back: z.literal(COVE_CURIO_BACK),
        page: z.int().min(1).max(16),
      }),
      z.strictObject({
        front: z.literal(WARRENS_CURIO_FRONT),
        back: z.literal(WARRENS_CURIO_BACK),
        page: z.int().min(1).max(16),
      }),
    ]),
    rows: z
      .array(
        z.strictObject({
          printed: z.string().min(1),
          iconId: z.string().regex(/^[0-9a-f]{10}$/),
          effect: curioEffectSchema.nullable(),
          reason: z.string().nullable(),
        }),
      )
      .min(1),
  })
  .superRefine((c, ctx) => {
    const namespace =
      c.source.front === WEALD_CURIO_FRONT
        ? "weald:"
        : c.source.front === COVE_CURIO_FRONT
          ? "cove:"
          : c.source.front === WARRENS_CURIO_FRONT
            ? "warrens:"
            : "";
    if (c.id !== `curio:${namespace}p${String(c.source.page).padStart(3, "0")}`)
      ctx.addIssue({ code: "custom", message: "卡 ID / 印刷页不一致" });
    if (c.rows.some((r) => (r.effect === null) !== (r.reason !== null)))
      ctx.addIssue({ code: "custom", message: "未确认行必须给出停点原因" });
  });
export const curioCatalogSchema = z
  .array(curioCardSchema)
  .length(24)
  .refine(
    (cards) =>
      new Set(cards.map((c) => c.id)).size === 24 &&
      cards.every((card) => card.source.front === CURIO_FRONT),
    "完整核心 24 张，不可混包、重复或缩减牌堆",
  );
export const wealdCurioCatalogSchema = z
  .array(curioCardSchema)
  .length(16)
  .refine(
    (cards) =>
      new Set(cards.map((card) => card.id)).size === 16 &&
      cards.every((card) => card.source.front === WEALD_CURIO_FRONT),
    "完整 Weald 16 张，不可混包、重复或缩减目录",
  );
export const curioFileSchema = z.strictObject({
  schema: z.literal("ddbg-curio-v1"),
  dictionaryVersion: z.literal("1.8"),
  cards: curioCatalogSchema,
});
export type CurioCard = z.infer<typeof curioCardSchema>;
export type CurioEffect = z.infer<typeof curioEffectSchema>;
export const wealdCurioFileSchema = curioFileSchema.extend({ cards: wealdCurioCatalogSchema });
export const coveCurioCatalogSchema = z
  .array(curioCardSchema)
  .length(16)
  .refine(
    (cards) =>
      new Set(cards.map((card) => card.id)).size === 16 &&
      cards.every((card) => card.source.front === COVE_CURIO_FRONT),
    "完整 Cove 16 张，不可混包、重复或缩减目录",
  );
export const coveCurioFileSchema = curioFileSchema.extend({ cards: coveCurioCatalogSchema });
export const warrensCurioCatalogSchema = z
  .array(curioCardSchema)
  .length(16)
  .refine(
    (cards) =>
      new Set(cards.map((card) => card.id)).size === 16 &&
      cards.every((card) => card.source.front === WARRENS_CURIO_FRONT),
    "完整 Warrens 16 张，不可混包、重复或缩减目录",
  );
export const warrensCurioFileSchema = curioFileSchema.extend({ cards: warrensCurioCatalogSchema });

/** R14、R-048：先检查整卡，未知行不能被 Torch 当作负面跳过；保持印刷顺序。 */
export function planCurioEffects(
  card: CurioCard,
  protectedByTorch: boolean,
): { status: "pending"; rows: CurioCard["rows"] } | { status: "ready"; effects: CurioEffect[] } {
  const unknown = card.rows.filter((row) => row.effect === null);
  if (unknown.length) return { status: "pending", rows: unknown };
  return {
    status: "ready",
    effects: card.rows.flatMap((row) =>
      row.effect && (!protectedByTorch || !isNegativeCurioEffect(row.effect)) ? [row.effect] : [],
    ),
  };
}

export function isCoveCurioCard(card: CurioCard): boolean {
  return card.source.front === COVE_CURIO_FRONT;
}

export type CurioResolutionStep = { readonly tag: "effect"; readonly effect: CurioEffect };

export type CurioResolutionPlan =
  | { readonly status: "pending"; readonly rows: CurioCard["rows"] }
  | { readonly status: "ready"; readonly steps: readonly CurioResolutionStep[] };

/** R-069 / R-220、Q-60：有未核准行则整卡停点；全行就绪后按印刷行序结算（含 Torch 跳过负面）。 */
export function buildCurioResolutionSteps(
  card: CurioCard,
  protectedByTorch: boolean,
): CurioResolutionPlan {
  const plan = planCurioEffects(card, protectedByTorch);
  if (plan.status === "pending") return plan;
  return {
    status: "ready",
    steps: plan.effects.map((effect) => ({ tag: "effect", effect }) as const),
  };
}

/** R14：Torch 只抑制负面效果，Buff、正面怪癖与奖励仍结算。 */
export function isNegativeCurioEffect(effect: CurioEffect): boolean {
  return (
    effect.type === "stress" ||
    effect.type === "drawDisease" ||
    (effect.type === "drawQuirk" && effect.polarity === "negative") ||
    (effect.type === "status" && effect.kind !== "buff")
  );
}
