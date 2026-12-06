import { areas, edges, orangeStar, tile } from "./room-tile-geometry-helpers.build";

export const warrens01RoomTile = tile({
  id: "room_tile:warrens:01",
  roomId: "room:warrens:01",
  number: 1,
  name: "Putrid Cellar",
  geometryVerified: true,
  geometryComplete: true,
  pendingReview: [],
  heroes: { aggressive: "F", defensive: "H", ranged: "H", support: "F" },
  monsters: { aggressive: "A", defensive: "B", ranged: "D", support: "D" },
  lootAreas: ["G"],
  areas: areas([
    { id: "A", capacity: 5 },
    { id: "B", capacity: 5 },
    { id: "C", capacity: 3 },
    { id: "D", capacity: 4 },
    { id: "E", capacity: 3 },
    { id: "F", capacity: 3 },
    { id: "G", capacity: 3 },
    { id: "H", capacity: 3 },
  ]),
  edges: edges(["A-C", "A-D", "B-D", "B-E", "C-F", "D-G", "E-H"]),
  necroticFungusAreas: [],
  zeroCapacityAreas: [],
  specialRegions: [orangeStar("A"), orangeStar("B"), orangeStar("D")],
  wallNotes: ["顶中 / 左 / 右通高粗黑隔开 A–B、C–D、D–E、F–G、G–H"],
});
