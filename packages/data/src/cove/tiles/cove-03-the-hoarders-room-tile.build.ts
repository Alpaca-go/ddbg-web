import type { TileGeometryLayer } from "./room-tile-geometry-helpers.build";

export const cove03RoomTileLayer: TileGeometryLayer = {
  areas: [
    { id: "A", capacity: 2, elevation: "high" },
    { id: "B", capacity: 2 },
    { id: "C", capacity: 3 },
    { id: "D", capacity: 3 },
    { id: "E", capacity: 5 },
    { id: "F", capacity: 3 },
    { id: "G", capacity: 3 },
    { id: "H", capacity: 4 },
    { id: "I", capacity: 4 },
    { id: "J", capacity: 3 },
  ],
  edgePairs: ["A-D", "B-C", "B-E", "C-F", "D-E", "D-G", "E-G", "F-H", "G-I", "I-J", "J-H"],
  heroes: { aggressive: "I", defensive: "I", ranged: "I", support: "I" },
  monsters: { aggressive: "D", defensive: "E", ranged: "A", support: "C" },
  lootAreas: [],
  printedSpecialAreas: [{ areaId: "C", printed: "绿，无字母" }],
  wallNotes: ["上排窄竖条与中部倒 L 粗黑"],
  geometryVerified: true,
};
