import { areas, edges, greenStar, orangeStar, tile } from "./room-tile-geometry-helpers.build";

export const warrens05RoomTile = tile({
  id: "room_tile:warrens:05",
  roomId: "room:warrens:05",
  number: 5,
  name: "Dumped Shinies",
  geometryVerified: true,
  geometryComplete: true,
  heroes: { aggressive: "I", defensive: "I", ranged: "I", support: "I" },
  monsters: { aggressive: "E", defensive: "F", ranged: "A", support: "C" },
  lootAreas: [],
  areas: areas([
    { id: "A", capacity: 2, elevation: "high" },
    { id: "B", capacity: 2, elevation: "low" },
    { id: "C", capacity: 2, elevation: "high" },
    { id: "D", capacity: 4, elevation: "low" },
    { id: "E", capacity: 4 },
    { id: "F", capacity: 4 },
    { id: "G", capacity: 3 },
    { id: "H", capacity: 3 },
    { id: "I", capacity: 4 },
  ]),
  edges: edges(["A-D", "B-D", "C-D", "D-E", "D-F", "E-F", "E-G", "F-H", "G-I", "H-I"]),
  necroticFungusAreas: [],
  zeroCapacityAreas: [],
  specialRegions: [orangeStar("B"), greenStar("B"), orangeStar("D")],
  wallNotes: ["顶排 A/B/C 短竖缝不共边"],
});
