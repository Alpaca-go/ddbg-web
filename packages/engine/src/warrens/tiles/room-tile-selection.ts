import {
  warrensNormalRoomCardSchema,
  type WarrensNormalRoomCard,
} from "../../../../data/src/warrens/rooms/room";
import type { WarrensRoomTile } from "../../../../data/src/warrens/tiles/room-tile-geometry";
import { WARRENS_APPROVED_ROOM_TILES } from "./room-tile-catalog";

export function selectWarrensRoomTile(cardInput: unknown, expectedTileId?: string) {
  const card = warrensNormalRoomCardSchema.safeParse(cardInput);
  const refused = (reason: string) => ({ status: "refused" as const, reason });
  if (!card.success) return refused("Warrens 房间身份无效");
  const matches = WARRENS_APPROVED_ROOM_TILES.filter(
    (tile) =>
      tile.roomId === card.data.id &&
      tile.location === card.data.location &&
      tile.number === card.data.number,
  );
  if (matches.length !== 1) return refused("对应 Warrens 板块几何尚未录入或重复");
  const tile = matches[0]!;
  if (tile.name !== card.data.name || (expectedTileId !== undefined && tile.id !== expectedTileId))
    return refused("Warrens 房间身份与已记录板块不一致");
  if (!tile.geometryVerified) return refused(`${tile.name} 几何尚未获批，不可参战`);
  if (tile.unresolvedMarkers.length) return refused(`${tile.name} 仍有未解析部署标记`);
  return {
    status: "matched" as const,
    tile,
    deployment: tile.deployment,
  };
}

export type WarrensRoomTileSelection =
  | ReturnType<typeof selectWarrensRoomTile>
  | { readonly status: "refused"; readonly reason: string };

export function warrensRoomCardFromUnknown(cardInput: unknown): WarrensNormalRoomCard | null {
  const parsed = warrensNormalRoomCardSchema.safeParse(cardInput);
  return parsed.success ? parsed.data : null;
}

export function isMatchedWarrensTile(selection: WarrensRoomTileSelection): selection is {
  readonly status: "matched";
  readonly tile: WarrensRoomTile;
  readonly deployment: WarrensRoomTile["deployment"];
} {
  return selection.status === "matched";
}
