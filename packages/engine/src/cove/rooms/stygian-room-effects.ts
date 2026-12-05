import rawCoveStygianRooms from "../../../../data/normalized/extension/cove/stygian_rooms.json";
import {
  coveStygianRoomsSchema,
  readCoveStygianRoomReplacement,
} from "../../../../data/src/cove/rooms/stygian-rooms";
import type { CoveRoomReviewedEffect } from "../../../../data/src/cove/rooms/room-effect-catalog";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { covePackSelected } from "../mechanics";

const coveStygianRooms = coveStygianRoomsSchema.parse(rawCoveStygianRooms);

export type ActiveCoveStygianRoom = (typeof coveStygianRooms.cards)[number];

/** Stygian + Cove 包 + full 规则：按被替换的普通房 id 返回印刷 Stygian 卡（保留牌池身份）。 */
export function readActiveCoveStygianRoom(d: DungeonState): ActiveCoveStygianRoom | undefined {
  if (d.mode !== "stygian" || d.stygianRoomRules !== "full" || !covePackSelected(d.contentPacks))
    return undefined;
  const cardId = d.roomCards?.active?.cardId;
  if (!cardId?.startsWith("room:cove:")) return undefined;
  return readCoveStygianRoomReplacement(coveStygianRooms, cardId);
}

export function coveStygianEffect<K extends CoveRoomReviewedEffect["kind"]>(
  d: DungeonState | undefined,
  kind: K,
): CoveRoomReviewedEffect | undefined {
  const effect = d ? readActiveCoveStygianRoom(d)?.reviewedEffect : undefined;
  if (!effect || effect.kind !== kind) return undefined;
  return effect;
}
