import {
  warrensRoomFileSchema,
  type WarrensNormalRoomCard,
} from "../../../../data/src/warrens/rooms/room";
import rooms from "../../../../data/normalized/extension/warrens/room.json";

const roomFile = warrensRoomFileSchema.parse(rooms);

export const WARRENS_APPROVED_ROOM_CARDS: readonly WarrensNormalRoomCard[] = roomFile.cards;
