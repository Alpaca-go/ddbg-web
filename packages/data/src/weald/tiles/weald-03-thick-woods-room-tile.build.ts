import { edges, areas, tile } from "./room-tile-geometry-helpers.build";
import { WEALD_TILES_FRONT } from "./room-tile-geometry";

export const weald03RoomTile = tile({
  id: "room_tile:weald:03",
  rawId: "dungeon_tile:weald:p002",
  roomId: "room:weald:03",
  number: 3,
  name: "Thick Woods",
  source: { file: WEALD_TILES_FRONT, page: 2, face: "front" },
  geometryVerified: true,
  geometryComplete: true,
  heroes: { aggressive: "C", defensive: "F", ranged: "J", support: "J" },
  monsters: { aggressive: "H", defensive: "G", ranged: "B", support: "E" },
  lootAreas: ["A", "D", "I", "K"],
  areas: areas([
    { id: "A", capacity: 2 },
    { id: "B", capacity: 2 },
    { id: "C", capacity: 4 },
    { id: "D", capacity: 2 },
    { id: "E", capacity: 2 },
    { id: "F", capacity: 5 },
    { id: "G", capacity: 3 },
    { id: "H", capacity: 3 },
    { id: "I", capacity: 2 },
    { id: "J", capacity: 4 },
    { id: "K", capacity: 2 },
  ]),
  edges: edges(
    ["A-B", "B-C", "B-E", "C-D", "C-E", "C-F", "E-F", "F-G", "F-H", "G-I", "H-K", "J-K"],
    ["A-E", "G-J", "H-J"],
  ),
  necroticFungusAreas: ["B", "G"],
  zeroCapacityAreas: [],
  specialRegions: [],
  wallNotes: ["F–J 横向黑块", "I–J 竖缝", "E 下方／G 上方黑块", "D 下方／H 上方黑块"],
});
