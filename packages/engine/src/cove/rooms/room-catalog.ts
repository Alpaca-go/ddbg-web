import { coveRoomFileSchema, type CoveRoomCard } from "../../../../data/src/cove/rooms/room";
import rooms from "../../../../data/normalized/extension/cove/room.json";

const roomFile = coveRoomFileSchema.parse(rooms);

/** 九张普通房间（01–09）；Boss 10–12 不进入出征牌堆（R-048）。 */
export const COVE_APPROVED_ROOM_CARDS: readonly CoveRoomCard[] = roomFile.cards.filter(
  (card) => !card.boss,
);

export const COVE_BOSS_ROOM_CARDS = roomFile.cards.filter((card) => card.boss);
