import { z } from "zod";

export const WARRENS_ROOM_FRONT =
  "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_04_EN_WARRENS/DD_EN_WARRENS_CARDS_63x88_rooms_FRONT.pdf";
export const WARRENS_ROOM_BACK =
  "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_04_EN_WARRENS/DD_EN_WARRENS_CARDS_63x88_rooms_BACK.pdf";

/** 房间规则在 `room-effect-catalog` 定义，此处记录已发布的绑定状态。 */
const reviewedEffectSchema = z.strictObject({
  summary: z.string().min(1),
  runtimeReady: z.literal(true),
  effectAreaBinding: z.literal("confirmed"),
});

const sourceSchema = z.strictObject({
  front: z.literal(WARRENS_ROOM_FRONT),
  back: z.literal(WARRENS_ROOM_BACK),
  page: z.int().min(1).max(9),
});

/** 九张普通 Warrens 房间（p1–p9）。 */
export const warrensNormalRoomCardSchema = z
  .strictObject({
    id: z.string().regex(/^room:warrens:\d{2}$/),
    name: z.string().min(1),
    copies: z.literal(1),
    location: z.literal("warrens"),
    number: z.int().min(1).max(9),
    boss: z.literal(false),
    printedLines: z.array(z.string()).min(1),
    source: sourceSchema,
    reviewedEffect: reviewedEffectSchema.nullable(),
    pendingReview: z.array(z.string()),
  })
  .superRefine((card, ctx) => {
    const expected = `room:warrens:${String(card.number).padStart(2, "0")}`;
    if (card.id !== expected || card.number !== card.source.page)
      ctx.addIssue({ code: "custom", message: "Warrens 普通房间身份与房间号/印刷页不一致" });
  });

const roomEffectSchema = z.discriminatedUnion("runtimeReady", [
  z.strictObject({
    summary: z.string().min(1),
    runtimeReady: z.literal(false),
    effectAreaBinding: z.literal("pending"),
  }),
  z.strictObject({
    summary: z.string().min(1),
    runtimeReady: z.literal(true),
    effectAreaBinding: z.literal("confirmed"),
  }),
]);

const bossRoomSourceSchema = z.strictObject({
  front: z.literal(WARRENS_ROOM_FRONT),
  back: z.literal(WARRENS_ROOM_BACK),
  page: z.int().min(10).max(12),
});

/** 三张 Boss 房（p10–p12）：只作 Boss 部署来源，poolEligible=false，不进入普通房间牌堆。 */
export const warrensBossRoomCardSchema = z
  .strictObject({
    id: z.enum(["room:warrens:10", "room:warrens:11", "room:warrens:12"]),
    name: z.string().min(1),
    copies: z.literal(1),
    location: z.literal("warrens"),
    number: z.int().min(10).max(12),
    boss: z.literal(true),
    poolEligible: z.literal(false),
    printedLines: z.array(z.string()).min(1),
    source: bossRoomSourceSchema,
    reviewedEffect: roomEffectSchema.nullable(),
    classificationEvidence: z.array(z.string()).min(1),
    pendingReview: z.array(z.string()),
  })
  .superRefine((card, ctx) => {
    const expected = `room:warrens:${String(card.number).padStart(2, "0")}`;
    if (card.id !== expected || card.number !== card.source.page)
      ctx.addIssue({ code: "custom", message: "Warrens Boss 房身份与房间号/印刷页不一致" });
  });

/** 十二张 Warrens 房间（普通房 p1–p9 + Boss 房 p10–p12）。 */
export const warrensRoomCardSchema = z.discriminatedUnion("boss", [
  warrensNormalRoomCardSchema,
  warrensBossRoomCardSchema,
]);

export const warrensRoomCatalogSchema = z
  .array(warrensRoomCardSchema)
  .length(12)
  .refine((cards) => new Set(cards.map((c) => c.id)).size === 12, "十二张 Warrens 房间不可重复")
  .refine((cards) => cards.filter((c) => !c.boss).length === 9, "必须恰好包含九张 Warrens 普通房间")
  .refine((cards) => cards.filter((c) => c.boss).length === 3, "必须恰好包含三张 Warrens Boss 房");

export const warrensRoomFileSchema = z
  .strictObject({
    schema: z.literal("ddbg-warrens-room-v1"),
    cards: warrensRoomCatalogSchema,
  })
  .superRefine((file, ctx) => {
    const pages = file.cards.map((c) => c.source.page).sort((a, b) => a - b);
    if (pages.join(",") !== "1,2,3,4,5,6,7,8,9,10,11,12")
      ctx.addIssue({ code: "custom", message: "必须包含 Warrens 印刷 p1–p12 十二张房间" });
  });

export type WarrensRoomCard = z.infer<typeof warrensRoomCardSchema>;
export type WarrensNormalRoomCard = z.infer<typeof warrensNormalRoomCardSchema>;
export type WarrensBossRoomCard = z.infer<typeof warrensBossRoomCardSchema>;
