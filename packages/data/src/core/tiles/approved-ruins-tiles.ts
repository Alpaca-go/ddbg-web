import { ruinsRoomTileShape } from "./ruins-room-tile";
import approvedExtraRuinsTiles from "./approved-ruins-catalog";

/** 深度锁定获批整面；不能只改usable、出生、特殊区域或来源绕过审批。 */
// 两边均已过同一strictObject投影，字段顺序固定；只预计算获批常量，不缓存外部输入。
const approvedFingerprints = new Map(
  approvedExtraRuinsTiles.map((tile) => [tile.id, JSON.stringify(tile)]),
);
export const approvedExtraRuinsTileSchema = ruinsRoomTileShape.superRefine((tile, ctx) => {
  if (JSON.stringify(tile) !== approvedFingerprints.get(tile.id))
    ctx.addIssue({ code: "custom", message: "已核准板块面或完整运行时记录漂移，拒绝改写" });
});
