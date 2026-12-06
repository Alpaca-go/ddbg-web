import type { TileGeometryLayer } from "./room-tile-geometry-helpers.build";

export const cove09RoomTileLayer: TileGeometryLayer = {
  areas: [
    { id: "A", capacity: 3 },
    { id: "B", capacity: 2 },
    { id: "C", capacity: 2, elevation: "high" },
    { id: "D", capacity: 6 },
    { id: "E", capacity: 2 },
    { id: "F", capacity: 2 },
    { id: "G", capacity: 3 },
    { id: "H", capacity: 2 },
  ],
  edgePairs: ["A-B", "A-D", "B-E", "C-D", "D-E", "D-F", "D-G", "F-H", "G-H"],
  heroes: { aggressive: "H", defensive: "A", ranged: "E", support: "E" },
  monsters: { aggressive: "D", defensive: "D", ranged: "D", support: "C" },
  lootAreas: ["D"],
  printedSpecialAreas: [{ areaId: "D", printed: "橙/红，无字母" }],
  wallNotes: ["左上/左下大块与 E–F 间横条粗黑"],
  geometryVerified: true,
};
