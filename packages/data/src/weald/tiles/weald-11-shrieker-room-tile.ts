import { z } from "zod";
import { wealdRoomTileBaseSchema, WEALD_TILES_FRONT } from "./room-tile-geometry";

/** 独立 Boss 面，不放宽普通九房目录。 */
export const wealdShriekerTileSchema = wealdRoomTileBaseSchema
  .safeExtend({
    id: z.literal("room_tile:weald:11"),
    rawId: z.literal("dungeon_tile:weald:p006"),
    roomId: z.literal("room:weald:11"),
    number: z.literal(11),
    geometryVerified: z.literal(true),
    geometryComplete: z.literal(true),
    source: z.strictObject({
      file: z.literal(WEALD_TILES_FRONT),
      page: z.literal(6),
      face: z.literal("front"),
    }),
  })
  .superRefine((tile, ctx) => {
    const capacities = [4, 4, 4, 3, 5, 3, 3, 4, 4, 2];
    if (
      tile.areas.length !== 10 ||
      tile.areas.some(
        (a, i) =>
          a.id !== "ABCDEFGHIJ"[i] ||
          a.capacity !== capacities[i] ||
          a.elevation !== "normal" ||
          a.zeroCapacity,
      )
    )
      ctx.addIssue({ code: "custom", message: "十区身份、容量或地形不符" });
    const pairs = tile.edges.map((e) => [e.from, e.to].sort().join(""));
    if (
      tile.edges.some((e) => e.blocked || e.cornerOnly) ||
      pairs.sort().join(" ") !== "AB AD BC BE CF DE DG EF EH FI GH GJ HI HJ"
    )
      ctx.addIssue({ code: "custom", message: "14 对共边不符或重复" });
    const h = tile.deployment.heroes,
      m = tile.deployment.monsters;
    if (
      [h.aggressive, h.defensive, h.ranged, h.support].join() !== "J,J,C,C" ||
      Object.values(m).some((a) => a !== "E") ||
      tile.deployment.lootAreas.join() !== "A,E,I" ||
      tile.necroticFungusAreas.length ||
      tile.zeroCapacityAreas.length ||
      tile.specialRegions.length
    )
      ctx.addIssue({ code: "custom", message: "部署、宝箱或区域机制不符" });
  });
