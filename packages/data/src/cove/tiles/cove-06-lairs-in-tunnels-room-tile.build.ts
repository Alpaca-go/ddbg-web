import type { TileGeometryLayer } from "./room-tile-geometry-helpers.build";

export const cove06RoomTileLayer: TileGeometryLayer = {
  areas: [
    { id: "A", capacity: 2 },
    { id: "B", capacity: 4 },
    { id: "C", capacity: 3 },
    { id: "D", capacity: 3 },
    { id: "E", capacity: 3 },
    { id: "F", capacity: 2 },
    { id: "G", capacity: 3 },
    { id: "H", capacity: 4 },
    { id: "I", capacity: 3 },
  ],
  edgePairs: ["A-B", "B-C", "B-E", "D-E", "D-G", "E-H", "F-I", "H-I"],
  heroes: { aggressive: "H", defensive: "H", ranged: "H", support: "H" },
  monsters: { aggressive: "B", defensive: "D", ranged: "B", support: "B" },
  lootAreas: ["A", "F"],
  printedSpecialAreas: [
    { areaId: "C", printed: "绿，无字母" },
    { areaId: "E", printed: "橙/红，无字母" },
    { areaId: "G", printed: "绿，无字母" },
  ],
  wallNotes: ["左上 L、右侧大块、左右下角与 G–H 间竖条粗黑"],
  geometryVerified: true,
};
