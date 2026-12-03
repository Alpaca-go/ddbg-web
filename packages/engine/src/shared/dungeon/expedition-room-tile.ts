import type { DungeonState } from "./dungeon";
import { readExpeditionRoomRegion } from "./expedition-room-catalog";
import { readRoomTile } from "../core/room-tile-selection";
import {
  selectWealdRoomTile,
  wealdRoomCardFromUnknown,
} from "../../weald/rooms/room-tile-selection";
import {
  coveRoomCardFromUnknown,
  selectCoveRoomTile,
} from "../../cove/rooms/room-tile-selection";
import { covePackSelected } from "../../cove/mechanics";

/** 按出征地点选择房间板块校验（Weald / Cove 走扩展选板，遗迹走核心目录）。 */
export function readExpeditionRoomTile(
  card: unknown,
  d: Pick<DungeonState, "questDistribution" | "contentPacks" | "monsterPool" | "roomCards">,
  expectedTileId?: string,
) {
  const region = readExpeditionRoomRegion(d as DungeonState);
  if (region === "weald") {
    const wealdCard = wealdRoomCardFromUnknown(card);
    if (!wealdCard) return { status: "refused" as const, reason: "Weald 房间身份无效（R-048）" };
    return selectWealdRoomTile(wealdCard, expectedTileId);
  }
  if (region === "cove" && covePackSelected(d.contentPacks)) {
    const coveCard = coveRoomCardFromUnknown(card);
    if (!coveCard) return { status: "refused" as const, reason: "Cove 房间身份无效（R-048）" };
    return selectCoveRoomTile(coveCard, expectedTileId);
  }
  return readRoomTile(card, expectedTileId);
}
