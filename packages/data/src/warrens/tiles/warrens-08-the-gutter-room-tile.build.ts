import { areas, edges, orangeStar, tile } from "./room-tile-geometry-helpers.build";

export const warrens08RoomTile = tile({
  id: "room_tile:warrens:08",
  roomId: "room:warrens:08",
  number: 8,
  name: "The Gutter",
  geometryVerified: true,
  geometryComplete: true,
  pendingReview: [],
  heroes: { aggressive: "F", defensive: "B", ranged: "F", support: "G" },
  monsters: { aggressive: "A", defensive: "B", ranged: "A", support: "B" },
  lootAreas: ["B", "G"],
  areas: areas([
    { id: "A", capacity: 4 },
    { id: "B", capacity: 4 },
    { id: "C", capacity: 3 },
    { id: "D", capacity: 3, elevation: "low" },
    { id: "E", capacity: 3 },
    { id: "F", capacity: 4 },
    { id: "G", capacity: 4 },
  ]),
  edges: edges(["A-C", "C-F", "B-E", "E-G", "C-D", "D-E"]),
  necroticFungusAreas: [],
  zeroCapacityAreas: [],
  specialRegions: [orangeStar("D")],
  wallNotes: ["十字粗黑带左右臂；B 同格英雄防御与怪物支援"],
});
