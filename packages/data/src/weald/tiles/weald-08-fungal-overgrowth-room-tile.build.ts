import { edges, areas, tile } from "./room-tile-geometry-helpers.build";
import { WEALD_TILES_BACK } from "./room-tile-geometry";

export const weald08RoomTile = tile({
  id: "room_tile:weald:08",
  rawId: "dungeon_tile:weald:p004",
  roomId: "room:weald:08",
  number: 8,
  name: "Fungal Overgrowth",
  source: { file: WEALD_TILES_BACK, page: 4, face: "back" },
  geometryVerified: true,
  geometryComplete: true,
  heroes: { aggressive: "I", defensive: "I", ranged: "G", support: "H" },
  monsters: { aggressive: "H", defensive: "D", ranged: "C", support: "D" },
  lootAreas: ["A", "B"],
  areas: areas([
    { id: "A", capacity: 3 },
    { id: "B", capacity: 3, elevation: "low" },
    { id: "C", capacity: 3 },
    { id: "D", capacity: 4 },
    { id: "E", capacity: 4 },
    { id: "F", capacity: 2 },
    { id: "G", capacity: 3 },
    { id: "H", capacity: 3, elevation: "low" },
    { id: "I", capacity: 6 },
  ]),
  edges: edges(
    ["A-B", "B-E", "C-D", "D-E", "D-I", "E-F", "E-H", "E-I", "F-G", "G-H", "H-I"],
    ["A-E", "B-D", "E-G", "F-H"],
  ),
  necroticFungusAreas: ["C", "E"],
  zeroCapacityAreas: [],
  specialRegions: [],
  wallNotes: ["A 下方／F 上方", "B 右至 C 左缺口", "H 下方至 G／I 底间缺口"],
});
