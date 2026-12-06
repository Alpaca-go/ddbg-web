import { edges, areas, tile } from "./room-tile-geometry-helpers.build";
import { WEALD_TILES_BACK } from "./room-tile-geometry";

export const weald06RoomTile = tile({
  id: "room_tile:weald:06",
  rawId: "dungeon_tile:weald:p003",
  roomId: "room:weald:06",
  number: 6,
  name: "Chase in the Woods",
  source: { file: WEALD_TILES_BACK, page: 3, face: "back" },
  geometryVerified: true,
  geometryComplete: true,
  heroes: { aggressive: "G", defensive: "A", ranged: "H", support: "D" },
  monsters: { aggressive: "F", defensive: "E", ranged: "C", support: "B" },
  lootAreas: ["H"],
  areas: areas([
    { id: "A", capacity: 5 },
    { id: "B", capacity: 6 },
    { id: "C", capacity: 3 },
    { id: "D", capacity: 4 },
    { id: "E", capacity: 2 },
    { id: "F", capacity: 6 },
    { id: "G", capacity: 5 },
    { id: "H", capacity: 2 },
  ]),
  edges: edges(["A-B", "A-C", "A-E", "B-D", "C-F", "D-F", "D-H", "E-G", "F-G"], ["B-C", "F-H"]),
  necroticFungusAreas: ["A", "C", "D"],
  zeroCapacityAreas: [],
  specialRegions: [],
  wallNotes: ["B 下方／C 上方", "E 与 C／F 间竖块", "C–D 竖块", "F–H 竖块"],
});
