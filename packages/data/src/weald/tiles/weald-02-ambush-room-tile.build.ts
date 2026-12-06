import { edges, areas, tile } from "./room-tile-geometry-helpers.build";
import { WEALD_TILES_BACK } from "./room-tile-geometry";

export const weald02RoomTile = tile({
  id: "room_tile:weald:02",
  rawId: "dungeon_tile:weald:p001",
  roomId: "room:weald:02",
  number: 2,
  name: "Ambush",
  source: { file: WEALD_TILES_BACK, page: 1, face: "back" },
  geometryVerified: true,
  geometryComplete: true,
  heroes: { aggressive: "E", defensive: "E", ranged: "E", support: "E" },
  monsters: { aggressive: "G", defensive: "I", ranged: "G", support: "F" },
  lootAreas: ["C"],
  areas: areas([
    { id: "A", capacity: 4 },
    { id: "B", capacity: 2, elevation: "high" },
    { id: "C", capacity: 3 },
    { id: "D", capacity: 4 },
    { id: "E", capacity: 6 },
    { id: "F", capacity: 4 },
    { id: "G", capacity: 5 },
    { id: "H", capacity: 3, elevation: "low" },
    { id: "I", capacity: 5 },
  ]),
  edges: edges(
    ["A-B", "A-D", "B-E", "C-F", "D-G", "E-H", "F-I", "G-H", "G-I", "H-I"],
    ["A-E", "D-H", "F-H"],
  ),
  necroticFungusAreas: [],
  zeroCapacityAreas: [],
  specialRegions: [],
  wallNotes: ["B–C 竖缝", "D–E 竖缝", "E–F 竖缝"],
});
