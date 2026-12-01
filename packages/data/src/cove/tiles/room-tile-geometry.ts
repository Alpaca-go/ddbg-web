import { z } from "zod";
import { coveTileSourceSchema } from "./room-tile";

const stanceSchema = z.strictObject({
  aggressive: z.string(),
  defensive: z.string(),
  ranged: z.string(),
  support: z.string(),
});

const coveGeometryDeploymentSchema = z.strictObject({
  printReview: z.literal("pending"),
  heroes: stanceSchema,
  monsters: stanceSchema,
  lootAreas: z.array(z.string()),
  markers: z.array(z.never()),
});

export const coveRoomTileGeometrySchema = z
  .strictObject({
    id: z.string().regex(/^room_tile:cove:\d{2}$/),
    rawId: z.string().regex(/^dungeon_tile:cove:p\d{3}$/),
    roomId: z.string().regex(/^room:cove:\d{2}$/),
    location: z.literal("cove"),
    number: z.int().min(1).max(12),
    name: z.string().min(1),
    boss: z.boolean(),
    poolEligible: z.boolean(),
    classificationEvidence: z.array(z.string()).optional(),
    source: coveTileSourceSchema,
    printedRoomNumber: z.union([z.int().min(1).max(12), z.null()]),
    geometryVerified: z.boolean(),
    geometryComplete: z.literal(false),
    usable: z.literal(false),
    runtimeReady: z.literal(false),
    pendingReview: z.array(z.string()).min(1),
    deployment: coveGeometryDeploymentSchema,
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
    zeroCapacityAreas: z.array(z.string()),
    printedSpecialAreas: z.array(
      z.strictObject({
        areaId: z.string(),
        printed: z.string().min(1),
      }),
    ),
    wallNotes: z.array(z.string()),
    unresolvedMarkers: z.array(z.never()),
  })
  .superRefine((tile, ctx) => {
    const expectedRoom = `room:cove:${String(tile.number).padStart(2, "0")}`;
    const expectedTile = `room_tile:cove:${String(tile.number).padStart(2, "0")}`;
    if (tile.roomId !== expectedRoom || tile.id !== expectedTile)
      ctx.addIssue({ code: "custom", message: "板块 ID / roomId 必须与 number 一致" });
    if (tile.boss !== tile.number >= 10)
      ctx.addIssue({ code: "custom", message: "Boss 分类必须与房间号 10–12 一致" });
    if (tile.boss && tile.poolEligible)
      ctx.addIssue({ code: "custom", message: "Boss 板块不得 poolEligible" });
    if (tile.boss && !tile.classificationEvidence?.length)
      ctx.addIssue({ code: "custom", message: "Boss 板块须保留 classificationEvidence" });
    if (!tile.boss && !tile.poolEligible)
      ctx.addIssue({ code: "custom", message: "普通板块须 poolEligible=true" });
    const ids = new Set(tile.areas.map((area) => area.id));
    if (ids.size !== tile.areas.length) ctx.addIssue({ code: "custom", message: "区域 ID 重复" });
    for (const edge of tile.edges) {
      if (!ids.has(edge.from) || !ids.has(edge.to) || edge.from === edge.to)
        ctx.addIssue({ code: "custom", message: "边引用未知区域" });
    }
    for (const placement of [
      tile.deployment.heroes.aggressive,
      tile.deployment.heroes.defensive,
      tile.deployment.heroes.ranged,
      tile.deployment.heroes.support,
      tile.deployment.monsters.aggressive,
      tile.deployment.monsters.defensive,
      tile.deployment.monsters.ranged,
      tile.deployment.monsters.support,
      ...tile.deployment.lootAreas,
    ])
      if (!ids.has(placement)) ctx.addIssue({ code: "custom", message: "部署引用未知区域" });
    for (const zid of tile.zeroCapacityAreas) {
      const area = tile.areas.find((a) => a.id === zid);
      if (!area) ctx.addIssue({ code: "custom", message: "零容量区引用未知区域" });
      else if (area.capacity !== 0)
        ctx.addIssue({ code: "custom", message: "零容量区容量必须为 0" });
    }
    for (const special of tile.printedSpecialAreas)
      if (!ids.has(special.areaId)) ctx.addIssue({ code: "custom", message: "特殊区引用未知区域" });
    if (tile.geometryVerified && (tile.usable || tile.runtimeReady || tile.geometryComplete))
      ctx.addIssue({
        code: "custom",
        message: "geometryVerified 不得伴随 usable/runtimeReady/geometryComplete 翻开",
      });
  });

export const coveRoomTileGeometryFileSchema = z
  .strictObject({
    schema: z.literal("ddbg-cove-room-tile-geometry-v0"),
    category: z.literal("cove_room_tile_geometry"),
    reviewDocument: z.literal("docs/reviews/Cove板块几何已填提案-2026-11-29-v3.md"),
    tiles: z
      .array(coveRoomTileGeometrySchema)
      .length(12)
      .refine((tiles) => new Set(tiles.map((t) => t.id)).size === 12, "十二张板块面不可重复"),
  })
  .superRefine((file, ctx) => {
    const numbers = file.tiles.map((t) => t.number).sort((a, b) => a - b);
    if (numbers.join(",") !== "1,2,3,4,5,6,7,8,9,10,11,12")
      ctx.addIssue({ code: "custom", message: "必须覆盖 Cove 1–12 号板块" });
    for (const tile of file.tiles) {
      if (tile.usable || tile.runtimeReady || tile.geometryComplete)
        ctx.addIssue({
          code: "custom",
          message: `${tile.id} usable/runtimeReady/geometryComplete 必须保持停点`,
        });
    }
    const tile07 = file.tiles.find((tile) => tile.number === 7);
    if (tile07?.geometryVerified)
      ctx.addIssue({
        code: "custom",
        message: "room_tile:cove:07 须保持 geometryVerified=false，直至 letter-map 与 v3 对齐",
      });
  });

export type CoveRoomTileGeometry = z.infer<typeof coveRoomTileGeometrySchema>;
