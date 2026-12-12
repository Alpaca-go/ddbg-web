import { z } from "zod";

/** Boss 目录引用 room_tile_geometry 的正式板块。 */
export function warrensBossTileReferenceSchema<const N extends 10 | 11 | 12>(number: N) {
  return z.strictObject({
    id: z.literal(`room_tile:warrens:${number}` as const),
    roomId: z.literal(`room:warrens:${number}` as const),
  });
}
