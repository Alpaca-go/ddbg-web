import { z } from "zod";
import { wealdRoomTileBaseSchema, WEALD_TILES_BACK } from "./room-tile-geometry";

/** 独立 Boss 几何复用区域／引用校验，不扩大普通九房目录。 */
export const wealdHagTileSchema = wealdRoomTileBaseSchema
  .safeExtend({
    id: z.literal("room_tile:weald:10"),
    rawId: z.literal("dungeon_tile:weald:p005"),
    roomId: z.literal("room:weald:10"),
    number: z.literal(10),
    geometryVerified: z.literal(true),
    geometryComplete: z.literal(true),
    source: z.strictObject({
      file: z.literal(WEALD_TILES_BACK),
      page: z.literal(5),
      face: z.literal("back"),
    }),
  })
  .superRefine((tile, ctx) => {
    const pairs = tile.edges.map((edge) => [edge.from, edge.to].sort().join("-"));
    if (new Set(pairs).size !== pairs.length)
      ctx.addIssue({ code: "custom", message: "Hag 板块区域对不可重复或反向重复" });
    if (
      tile.areas.length !== 11 ||
      tile.areas.some((a) => a.elevation !== "normal" || a.capacity === 0)
    )
      ctx.addIssue({ code: "custom", message: "10 号 11 区均为普通地形，无零容量区" });
  });
