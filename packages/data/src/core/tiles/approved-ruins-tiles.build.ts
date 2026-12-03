import { ruinsRoomTileShape, type ApprovedRuinsRoomTile } from "./ruins-room-tile";
import { ruins03RoomTile } from "./ruins-03-healing-fountain-room-tile.build";
import { ruins04RoomTile } from "./ruins-04-spiked-pit-room-tile.build";
import { ruins05RoomTile } from "./ruins-05-beacon-of-light-room-tile.build";
import { ruins06RoomTile } from "./ruins-06-treasure-chamber-room-tile.build";
import { ruins07RoomTile } from "./ruins-07-tomb-of-ancestor-room-tile.build";
import { ruins08RoomTile } from "./ruins-08-invocation-chamber-room-tile.build";
import { ruins09RoomTile } from "./ruins-09-old-abbey-room-tile.build";

// 目录沿用已发布的板块顺序。
export const approvedExtraRuinsTiles: readonly ApprovedRuinsRoomTile[] = [
  ruins03RoomTile,
  ruins05RoomTile,
  ruins04RoomTile,
  ruins06RoomTile,
  ruins07RoomTile,
  ruins08RoomTile,
  ruins09RoomTile,
];

/** 深度锁定获批整面；不能只改usable、出生、特殊区域或来源绕过审批。 */
// 两边均已过同一strictObject投影，字段顺序固定；只预计算获批常量，不缓存外部输入。
const approvedFingerprints = new Map(
  approvedExtraRuinsTiles.map((tile) => [tile.id, JSON.stringify(tile)]),
);
export const approvedExtraRuinsTileSchema = ruinsRoomTileShape.superRefine((tile, ctx) => {
  if (JSON.stringify(tile) !== approvedFingerprints.get(tile.id))
    ctx.addIssue({ code: "custom", message: "R-065/R-066获批面/完整运行时记录漂移，不批准改写" });
});
