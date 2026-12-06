import { areas, edges, orangeStar, tile } from "./room-tile-geometry-helpers.build";

export const warrens09RoomTile = tile({
  id: "room_tile:warrens:09",
  roomId: "room:warrens:09",
  number: 9,
  name: "Foul Throne",
  geometryVerified: true,
  geometryComplete: true,
  pendingReview: [],
  heroes: { aggressive: "F", defensive: "D", ranged: "G", support: "G" },
  monsters: { aggressive: "B", defensive: "B", ranged: "F", support: "D" },
  lootAreas: ["C"],
  areas: areas([
    { id: "A", capacity: 3 },
    { id: "B", capacity: 4 },
    { id: "C", capacity: 2 },
    { id: "D", capacity: 4 },
    { id: "E", capacity: 4 },
    { id: "F", capacity: 3, elevation: "high" },
    { id: "G", capacity: 4 },
    { id: "H", capacity: 3 },
  ]),
  edges: edges(["A-B", "A-E", "B-C", "C-D", "E-F", "E-G", "F-G", "D-H", "G-H"]),
  necroticFungusAreas: [],
  zeroCapacityAreas: [],
  specialRegions: [orangeStar("F")],
  wallNotes: ["原 I 并入 G（┐ 形）；高地 F 在 B 下粗黑之后"],
});
