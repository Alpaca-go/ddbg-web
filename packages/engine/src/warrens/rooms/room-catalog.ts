import {
  warrensRoomFileSchema,
  type WarrensBossRoomCard,
  type WarrensNormalRoomCard,
} from "../../../../data/src/warrens/rooms/room";
import rooms from "../../../../data/normalized/extension/warrens/room.json";

const roomFile = warrensRoomFileSchema.parse(rooms);

export const WARRENS_APPROVED_ROOM_CARDS: readonly WarrensNormalRoomCard[] = roomFile.cards.filter(
  (card): card is WarrensNormalRoomCard => !card.boss,
);

export const WARRENS_BOSS_ROOM_CARDS: readonly WarrensBossRoomCard[] = roomFile.cards.filter(
  (card): card is WarrensBossRoomCard => card.boss,
);
