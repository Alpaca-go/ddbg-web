import { z } from "zod";
import { iconIdSchema } from "../../shared/extract/common";

export const WARRENS_TILES_FRONT =
  "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_04_EN_WARRENS/DD_WARRENS_TILES_FRONT.pdf";
export const WARRENS_TILES_BACK =
  "DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_04_EN_WARRENS/DD_WARRENS_TILES_BACK.pdf";

/** 仅登记印刷可见的星标颜色；房间卡效果绑定仍待确认（runtimeReady 一律 false）。 */
export const warrensPrintedStarEffectSchema = z.enum(["printedOrangeStar", "printedGreenStar"]);

const deploymentSchema = z.strictObject({
  printReview: z.literal("verified"),
  heroes: z.strictObject({
    aggressive: z.string(),
    defensive: z.string(),
    ranged: z.string(),
    support: z.string(),
  }),
  monsters: z.strictObject({
    aggressive: z.string(),
    defensive: z.string(),
    ranged: z.string(),
    support: z.string(),
  }),
  lootAreas: z.array(z.string()),
  markers: z.array(
    z.strictObject({
      areaId: z.string(),
      iconId: iconIdSchema,
      semantic: z.string(),
      status: z.literal("confirmed"),
    }),
  ),
});

export const warrensRoomTileSchema = z
  .strictObject({
    id: z.string().regex(/^room_tile:warrens:\d{2}$/),
    rawId: z.string().regex(/^dungeon_tile:warrens:p\d{3}$/),
    roomId: z.string().regex(/^room:warrens:\d{2}$/),
    location: z.literal("warrens"),
    number: z.int().min(1).max(12),
    name: z.string().min(1),
    boss: z.boolean().optional(),
    poolEligible: z.boolean().optional(),
    source: z.strictObject({
      file: z.string().min(1),
      page: z.int().min(1).max(6),
      face: z.enum(["front", "back"]),
    }),
    ruling: z.literal("R-048"),
    geometryVerified: z.boolean(),
    geometryComplete: z.boolean(),
    usable: z.literal(false),
    pendingReview: z.array(z.string()),
    deployment: deploymentSchema,
    areas: z
      .array(
        z.strictObject({
          id: z.string(),
          capacity: z.int().nonnegative(),
          elevation: z.enum(["low", "normal", "high"]),
          zeroCapacity: z.boolean().optional(),
        }),
      )
      .min(1),
    edges: z.array(
      z.strictObject({
        from: z.string(),
        to: z.string(),
        cornerOnly: z.boolean(),
        blocked: z.boolean(),
      }),
    ),
    necroticFungusAreas: z.array(z.string()),
    zeroCapacityAreas: z.array(z.string()),
    specialRegions: z.array(
      z.strictObject({
        areaId: z.string(),
        iconId: iconIdSchema,
        effect: warrensPrintedStarEffectSchema,
        status: z.literal("confirmed"),
        printedText: z.string(),
        runtimeReady: z.boolean(),
      }),
    ),
    wallNotes: z.array(z.string()),
    unresolvedMarkers: z.array(z.never()),
  })
  .superRefine((tile, ctx) => {
    const nn = String(tile.number).padStart(2, "0");
    if (tile.id !== `room_tile:warrens:${nn}` || tile.roomId !== `room:warrens:${nn}`)
      ctx.addIssue({ code: "custom", message: "板块 ID / roomId 必须与 number 一致" });
    const expectedFile = tile.number % 2 === 1 ? WARRENS_TILES_FRONT : WARRENS_TILES_BACK;
    const expectedFace = tile.number % 2 === 1 ? "front" : "back";
    const expectedPage = Math.ceil(tile.number / 2);
    const expectedRaw = `dungeon_tile:warrens:p${String(expectedPage).padStart(3, "0")}`;
    if (
      tile.source.file !== expectedFile ||
      tile.source.face !== expectedFace ||
      tile.source.page !== expectedPage ||
      tile.rawId !== expectedRaw
    )
      ctx.addIssue({ code: "custom", message: "印刷来源面 / 页序 / rawId 与角标惯例不一致" });
    const isBoss = tile.number >= 10;
    if (isBoss) {
      if (tile.boss !== true || tile.poolEligible !== false)
        ctx.addIssue({
          code: "custom",
          message: "10–12 号 Boss 板块须 boss=true 且 poolEligible=false",
        });
    } else if (tile.boss === true || tile.poolEligible === false)
      ctx.addIssue({ code: "custom", message: "1–9 号普通板块不得标 Boss / 禁入池" });
    for (const region of tile.specialRegions) {
      if (region.runtimeReady)
        ctx.addIssue({
          code: "custom",
          message: "Warrens 星标效果绑定待确认，specialRegions.runtimeReady 须为 false",
        });
    }
    const ids = new Set(tile.areas.map((a) => a.id));
    if (ids.size !== tile.areas.length) ctx.addIssue({ code: "custom", message: "区域 ID 重复" });
    for (const areaId of [
      ...tile.necroticFungusAreas,
      ...tile.zeroCapacityAreas,
      ...tile.deployment.markers.map((m) => m.areaId),
      ...tile.specialRegions.map((r) => r.areaId),
      ...tile.deployment.lootAreas,
      tile.deployment.heroes.aggressive,
      tile.deployment.heroes.defensive,
      tile.deployment.heroes.ranged,
      tile.deployment.heroes.support,
      tile.deployment.monsters.aggressive,
      tile.deployment.monsters.defensive,
      tile.deployment.monsters.ranged,
      tile.deployment.monsters.support,
    ]) {
      if (!ids.has(areaId)) ctx.addIssue({ code: "custom", message: `引用未知区域：${areaId}` });
    }
    for (const edge of tile.edges) {
      if (!ids.has(edge.from) || !ids.has(edge.to) || edge.from === edge.to)
        ctx.addIssue({ code: "custom", message: "边引用未知区域" });
      if (edge.blocked)
        ctx.addIssue({ code: "custom", message: "Warrens 粗黑阻隔不写 blocked 边" });
    }
    for (const zid of tile.zeroCapacityAreas) {
      const area = tile.areas.find((a) => a.id === zid);
      if (area && area.capacity !== 0)
        ctx.addIssue({ code: "custom", message: "零容量区容量必须为 0" });
    }
    if (tile.geometryComplete && tile.pendingReview.length)
      ctx.addIssue({ code: "custom", message: "完整几何不能挂待审项" });
    if (!tile.geometryComplete && tile.pendingReview.length === 0)
      ctx.addIssue({ code: "custom", message: "不完整几何必须显式保留待审" });
  });

export const warrensRoomTileGeometryFileSchema = z
  .strictObject({
    schema: z.literal("ddbg-warrens-room-tile-geometry-v0"),
    category: z.literal("warrens_room_tile_geometry"),
    tiles: z
      .array(warrensRoomTileSchema)
      .length(12)
      .refine((tiles) => new Set(tiles.map((t) => t.id)).size === 12, "十二张板块面不可重复"),
  })
  .superRefine((file, ctx) => {
    const numbers = file.tiles.map((t) => t.number).sort((a, b) => a - b);
    if (numbers.join(",") !== "1,2,3,4,5,6,7,8,9,10,11,12")
      ctx.addIssue({ code: "custom", message: "必须覆盖角标 1–12" });
    if (new Set(file.tiles.map((t) => `${t.rawId}:${t.source.face}`)).size !== file.tiles.length)
      ctx.addIssue({ code: "custom", message: "不可重复使用同一印刷板块面" });
  });

export type WarrensRoomTile = z.infer<typeof warrensRoomTileSchema>;
