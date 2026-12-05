import { z } from "zod";
import { wealdRoomTileBaseSchema, WEALD_TILES_BACK } from "./room-tile-geometry";

/** 仅扩展独立 Boss 身份；普通九房 schema 的范围保持不变。 */
export const wealdPounderTileSchema = wealdRoomTileBaseSchema
  .safeExtend({
    id: z.literal("room_tile:weald:12"),
    rawId: z.literal("dungeon_tile:weald:p006"),
    roomId: z.literal("room:weald:12"),
    number: z.literal(12),
    geometryVerified: z.literal(true),
    geometryComplete: z.literal(true),
    source: z.strictObject({
      file: z.literal(WEALD_TILES_BACK),
      page: z.literal(6),
      face: z.literal("back"),
    }),
  })
  .superRefine((tile, ctx) => {
    const pairs = tile.edges.map((edge) => [edge.from, edge.to].sort().join("-"));
    if (new Set(pairs).size !== pairs.length)
      ctx.addIssue({ code: "custom", message: "Pounder 区域对不可重复或反向重复" });
    if (
      tile.areas.length !== 12 ||
      tile.areas.some((a) => a.elevation !== "normal" || a.capacity === 0)
    )
      ctx.addIssue({ code: "custom", message: "12 号十二区无高低地或零容量区" });
  });
