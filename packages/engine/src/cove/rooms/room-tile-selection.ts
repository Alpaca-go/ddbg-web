import { coveRoomCardSchema, type CoveRoomCard } from "../../../../data/src/cove/rooms/room";
import type { CoveRoomTileGeometry } from "../../../../data/src/cove/tiles/room-tile-geometry";
import { COVE_ROOM_TILE_GEOMETRIES } from "./room-tile-catalog";

/** R-048：Cove 板块参战校验；不翻转 usable / geometryVerified（出征仍受数据闸门约束）。 */
export function selectCoveRoomTile(cardInput: unknown, expectedTileId?: string) {
  const card = coveRoomCardSchema.safeParse(cardInput);
  const refused = (reason: string) => ({ status: "refused" as const, reason });
  if (!card.success) return refused("Cove 房间身份无效（R-048）");
  if (card.data.boss) return refused("Boss 房间留对应阶段，不开放普通战斗入口");
  const matches = COVE_ROOM_TILE_GEOMETRIES.filter(
    (tile) =>
      tile.roomId === card.data.id &&
      tile.location === card.data.location &&
      tile.number === card.data.number,
  );
  if (matches.length !== 1) return refused("对应 Cove 板块几何尚未录入或重复（R-048）");
  const tile = matches[0]!;
  if (tile.name !== card.data.name || (expectedTileId !== undefined && tile.id !== expectedTileId))
    return refused("Cove 房间身份与已记录板块不一致（R-048）");
  if (!tile.geometryVerified)
    return refused(`${tile.name} 几何尚未获批，不可参战（R-048）`);
  if (tile.unresolvedMarkers.length)
    return refused(`${tile.name} 仍有未解析部署标记（R-048）`);
  return {
    status: "matched" as const,
    tile,
    deployment: tile.deployment,
  };
}

export type CoveRoomTileSelection =
  | ReturnType<typeof selectCoveRoomTile>
  | { readonly status: "refused"; readonly reason: string };

export function isMatchedCoveTile(selection: CoveRoomTileSelection): selection is {
  readonly status: "matched";
  readonly tile: CoveRoomTileGeometry;
  readonly deployment: CoveRoomTileGeometry["deployment"];
} {
  return selection.status === "matched";
}

export function coveRoomCardFromUnknown(cardInput: unknown): CoveRoomCard | null {
  const parsed = coveRoomCardSchema.safeParse(cardInput);
  return parsed.success ? parsed.data : null;
}