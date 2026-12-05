import { wealdRoomFileSchema, type WealdRoomCard } from "../../../../data/src/weald/rooms/room";
import rooms from "../../../../data/normalized/extension/weald/room.json";
import { WEALD_APPROVED_ROOM_TILES } from "../tiles/room-tile-catalog";

const roomFile = wealdRoomFileSchema.parse(rooms);

export const WEALD_APPROVED_ROOM_CARDS: readonly WealdRoomCard[] = roomFile.cards.filter(
  (card) => !card.boss,
);
export const WEALD_BOSS_ROOM_CARDS: readonly WealdRoomCard[] = roomFile.cards.filter(
  (card) => card.boss,
);

export function wealdRoomCatalogForPacks(packs: readonly string[] | undefined) {
  if (packs !== undefined && !packs.includes("weald")) return null;
  return { rooms: WEALD_APPROVED_ROOM_CARDS, tiles: WEALD_APPROVED_ROOM_TILES };
}
