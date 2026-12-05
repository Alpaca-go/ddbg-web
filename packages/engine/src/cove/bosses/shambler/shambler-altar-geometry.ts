import type { CoveRoomTileGeometry } from "../../../../../data/src/cove/tiles/room-tile-geometry";
import { COVE_SHAMBLER_I_CONTENT } from "./shambler-i-content";
import { findCoveRoomTileGeometry } from "../../tiles/room-tile-catalog";

export const COVE_SHAMBLER_ROOM_TILE_ID = "room_tile:cove:11" as const;

const ALTAR_PRINTED_LABEL = "绿，无字母" as const;

/** v3 已签几何：11 面 C/I 绿区即祭坛（对照 FRONT p6 / room 卡正文）。 */
export function shamblerAltarSectionIds(
  tile: Pick<CoveRoomTileGeometry, "printedSpecialAreas" | "geometryVerified" | "number">,
): readonly string[] {
  if (tile.geometryVerified !== true || tile.number !== 11) return [];
  return tile.printedSpecialAreas
    .filter((entry) => entry.printed === ALTAR_PRINTED_LABEL)
    .map((entry) => entry.areaId)
    .sort();
}

export function assertShamblerAltarGeometry(): string | null {
  const tile = findCoveRoomTileGeometry(COVE_SHAMBLER_ROOM_TILE_ID);
  if (!tile || tile.geometryVerified !== true)
    return "Shambler's Altar：room_tile:cove:11 几何尚未签署";
  const fromGeometry = shamblerAltarSectionIds(tile);
  const expected = [...COVE_SHAMBLER_I_CONTENT.altar.triggerTileSections].sort();
  if (fromGeometry.join(",") !== expected.join(","))
    return `Shambler's Altar：已签几何绿区 [${fromGeometry.join("/")}] 与数据 C/I 不一致`;
  return null;
}
