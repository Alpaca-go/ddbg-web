import type { TileGeometryLayer } from "./room-tile-geometry-helpers.build";

export const cove04RoomTileLayer: TileGeometryLayer = {
  areas: [
    { id: "A", capacity: 2 },
    { id: "B", capacity: 3 },
    { id: "C", capacity: 2 },
    { id: "D", capacity: 3 },
    { id: "E", capacity: 3 },
    { id: "F", capacity: 3 },
    { id: "G", capacity: 2 },
    { id: "H", capacity: 3 },
    { id: "I", capacity: 2 },
    { id: "J", capacity: 3 },
    { id: "K", capacity: 3 },
  ],
  edgePairs: ["A-B", "B-E", "C-F", "D-E", "D-G", "E-H", "F-K", "G-I", "H-J", "J-K"],
  heroes: { aggressive: "J", defensive: "J", ranged: "I", support: "J" },
  monsters: { aggressive: "D", defensive: "K", ranged: "D", support: "E" },
  lootAreas: [],
  printedSpecialAreas: [
    { areaId: "A", printed: "绿，无字母" },
    { areaId: "C", printed: "绿，无字母" },
  ],
  wallNotes: ["左上 L、右侧大块、左下中竖条粗黑"],
  geometryVerified: true,
};
