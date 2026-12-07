import { areas, edges, orangeStar, tile } from "./room-tile-geometry-helpers.build";

export const warrens07RoomTile = tile({
  id: "room_tile:warrens:07",
  roomId: "room:warrens:07",
  number: 7,
  name: "Swinery",
  geometryVerified: true,
  geometryComplete: true,
  heroes: { aggressive: "H", defensive: "G", ranged: "G", support: "G" },
  monsters: { aggressive: "D", defensive: "I", ranged: "A", support: "C" },
  lootAreas: ["C", "F", "H"],
  areas: areas([
    { id: "A", capacity: 3 },
    { id: "B", capacity: 3 },
    { id: "C", capacity: 4 },
    { id: "D", capacity: 3 },
    { id: "E", capacity: 3 },
    { id: "F", capacity: 3 },
    { id: "G", capacity: 3 },
    { id: "H", capacity: 3 },
    { id: "I", capacity: 4 },
  ]),
  edges: edges(["A-B", "B-C", "A-D", "B-E", "D-E", "E-G", "E-H", "F-I", "G-H", "H-I"]),
  necroticFungusAreas: [],
  zeroCapacityAreas: [],
  specialRegions: [orangeStar("A"), orangeStar("C"), orangeStar("D"), orangeStar("I")],
  wallNotes: ["F 左上 ┐ 形粗黑，C–F 不共边"],
});
