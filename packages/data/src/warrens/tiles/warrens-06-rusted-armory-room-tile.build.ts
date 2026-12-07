import { areas, edges, orangeStar, tile } from "./room-tile-geometry-helpers.build";

export const warrens06RoomTile = tile({
  id: "room_tile:warrens:06",
  roomId: "room:warrens:06",
  number: 6,
  name: "Rusted Armory",
  geometryVerified: true,
  geometryComplete: true,
  heroes: { aggressive: "H", defensive: "H", ranged: "H", support: "H" },
  monsters: { aggressive: "D", defensive: "F", ranged: "B", support: "G" },
  lootAreas: ["A", "C", "I"],
  areas: areas([
    { id: "A", capacity: 2 },
    { id: "B", capacity: 4 },
    { id: "C", capacity: 2 },
    { id: "D", capacity: 4 },
    { id: "E", capacity: 4 },
    { id: "F", capacity: 4 },
    { id: "G", capacity: 3 },
    { id: "H", capacity: 4 },
    { id: "I", capacity: 3 },
  ]),
  edges: edges(["A-D", "D-G", "B-E", "E-H", "C-F", "F-I", "D-E", "E-F"]),
  necroticFungusAreas: [],
  zeroCapacityAreas: [],
  specialRegions: [orangeStar("D"), orangeStar("F"), orangeStar("G"), orangeStar("I")],
  wallNotes: ["中排竖粗黑中断，D–E、E–F 共细边"],
});
