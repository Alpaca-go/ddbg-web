import { areas, edges, orangeStar, tile } from "./room-tile-geometry-helpers.build";

export const warrens02RoomTile = tile({
  id: "room_tile:warrens:02",
  roomId: "room:warrens:02",
  number: 2,
  name: "The Sewage",
  geometryVerified: true,
  geometryComplete: true,
  heroes: { aggressive: "I", defensive: "I", ranged: "K", support: "I" },
  monsters: { aggressive: "D", defensive: "D", ranged: "B", support: "A" },
  lootAreas: ["C"],
  areas: areas([
    { id: "A", capacity: 3 },
    { id: "B", capacity: 2, elevation: "high" },
    { id: "C", capacity: 2 },
    { id: "D", capacity: 3 },
    { id: "E", capacity: 4 },
    { id: "F", capacity: 3 },
    { id: "G", capacity: 4 },
    { id: "H", capacity: 2, elevation: "high" },
    { id: "I", capacity: 4 },
    { id: "J", capacity: 5 },
    { id: "K", capacity: 3 },
  ]),
  edges: edges(
    ["A-B", "A-D", "B-E", "C-F", "D-G", "E-F", "E-G", "E-H", "E-J", "F-H", "G-I", "H-K", "J-K"],
    ["G-H", "G-J"],
  ),
  necroticFungusAreas: [],
  zeroCapacityAreas: [],
  specialRegions: [orangeStar("E"), orangeStar("F"), orangeStar("G"), orangeStar("J")],
  wallNotes: ["格栅带粗黑中断并入 G；J 为 L 形"],
});
