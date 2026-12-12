import rawRooms from "../../../../data/normalized/extension/warrens/stygian_rooms.json";
import {
  WARRENS_STYGIAN_ROOM_RULES,
  warrensStygianRoomsSchema,
} from "../../../../data/src/warrens/rooms/stygian-rooms";
import type { DungeonState } from "../../shared/dungeon/dungeon";

const replacements = warrensStygianRoomsSchema.parse(rawRooms).cards;

export type WarrensStygianRoomContext = Pick<DungeonState, "contentPacks" | "roomCards"> &
  Partial<Pick<DungeonState, "mode" | "stygianRoomRules" | "warrensStygianRoomRules">>;

export function readActiveWarrensStygianRoom(d: WarrensStygianRoomContext | undefined) {
  if (
    d?.mode !== "stygian" ||
    d.stygianRoomRules !== "full" ||
    d.warrensStygianRoomRules !== WARRENS_STYGIAN_ROOM_RULES ||
    !d.contentPacks?.includes("warrens")
  )
    return undefined;
  const cardId = d.roomCards?.active?.cardId;
  return replacements.find((room) => room.replacesCardId === cardId && room.rule);
}
