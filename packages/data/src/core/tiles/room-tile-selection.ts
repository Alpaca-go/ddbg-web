import { roomCardSchema } from "../rooms/room";
import { roomTileGeometryFileSchema } from "./room-tile";

/** 按房间身份匹配独立面；入库与可参战分别校验，不按PDF页码或名称兜底。 */
export function selectRoomTile(cardInput: unknown, catalogInput: unknown, expectedTileId?: string) {
  return roomTileReader(catalogInput)(cardInput, expectedTileId);
}

/** 私有闭包只保留 Zod 解析后、与原输入隔离的几何目录。单张房间和已部署的板块 id 仍逐次验证。 */
export function roomTileReader(catalogInput: unknown) {
  const catalog = roomTileGeometryFileSchema.safeParse(catalogInput);
  return (cardInput: unknown, expectedTileId?: string) => {
    const card = roomCardSchema.safeParse(cardInput);
    const refused = (reason: string) => ({ status: "refused" as const, reason });
    if (!card.success || !catalog.success) return refused("房间身份或板块目录无效");
    if (card.data.boss) return refused("Boss房间留对应阶段，不开放普通战斗入口");
    const matches = catalog.data.tiles.filter(
      (tile) =>
        tile.roomId === card.data.id &&
        tile.location === card.data.location &&
        tile.number === card.data.number,
    );
    if (matches.length !== 1) return refused("对应板块几何 / 部署尚未获批，保持已抽原牌");
    const tile = matches[0]!;
    if (
      tile.name !== card.data.name ||
      (expectedTileId !== undefined && tile.id !== expectedTileId)
    )
      return refused("房间身份与已记录板块不一致，不替换已抽原牌");
    if (
      !tile.geometryVerified ||
      tile.deployment?.printReview !== "verified" ||
      tile.unresolvedMarkers.length
    )
      return refused(`${tile.name} 已入库，但完整运行时尚未就绪或部署尚未获批；不可参战`);
    if (
      !tile.usable ||
      ("specialRegions" in tile &&
        tile.specialRegions.some((r) => !r.runtimeReady || r.status !== "confirmed"))
    )
      return refused(`${tile.name} 已入库，但完整特殊运行时尚未就绪；不可参战`);
    return structuredClone({ status: "matched" as const, tile, deployment: tile.deployment });
  };
}
