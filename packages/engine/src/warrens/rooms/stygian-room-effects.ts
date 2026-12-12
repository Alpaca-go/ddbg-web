import rawRooms from "../../../../data/normalized/extension/warrens/stygian_rooms.json";
import {
  LEGACY_WARRENS_STYGIAN_ROOM_RULES,
  type WarrensStygianRule,
  WARRENS_STYGIAN_ROOM_RULES,
  warrensStygianRoomsSchema,
} from "../../../../data/src/warrens/rooms/stygian-rooms";
import type { DungeonState } from "../../shared/dungeon/dungeon";

const replacements = warrensStygianRoomsSchema.parse(rawRooms).cards;

export type WarrensStygianRoomContext = Pick<DungeonState, "contentPacks" | "roomCards"> &
  Partial<
    Pick<
      DungeonState,
      "mode" | "stygianRoomRules" | "warrensStygianRoomRules" | "warrensGameplayRules"
    >
  >;

export function readActiveWarrensStygianRoom(d: WarrensStygianRoomContext | undefined) {
  if (
    d?.mode !== "stygian" ||
    d.stygianRoomRules !== "full" ||
    !d.warrensStygianRoomRules ||
    !d.contentPacks?.includes("warrens")
  )
    return undefined;
  const cardId = d.roomCards?.active?.cardId;
  return replacements.find(
    (room) =>
      room.replacesCardId === cardId &&
      (d.warrensStygianRoomRules === WARRENS_STYGIAN_ROOM_RULES ||
        (d.warrensStygianRoomRules === LEGACY_WARRENS_STYGIAN_ROOM_RULES && room.number === 1)),
  );
}

export function readWarrensStygianRule<K extends WarrensStygianRule["kind"]>(
  dungeon: WarrensStygianRoomContext | undefined,
  kind: K,
): Extract<WarrensStygianRule, { kind: K }> | undefined {
  const rule = readActiveWarrensStygianRoom(dungeon)?.rule;
  return rule?.kind === kind ? (rule as Extract<WarrensStygianRule, { kind: K }>) : undefined;
}
