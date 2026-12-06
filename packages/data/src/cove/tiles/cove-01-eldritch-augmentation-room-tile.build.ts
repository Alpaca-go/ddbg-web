import type { TileGeometryLayer } from "./room-tile-geometry-helpers.build";

export const cove01RoomTileLayer: TileGeometryLayer = {
  areas: [
    { id: "A", capacity: 2 },
    { id: "B", capacity: 3 },
    { id: "C", capacity: 2 },
    { id: "D", capacity: 4 },
    { id: "E", capacity: 2 },
    { id: "F", capacity: 4 },
    { id: "G", capacity: 2 },
    { id: "H", capacity: 4 },
    { id: "I", capacity: 4 },
  ],
  edgePairs: ["A-D", "B-E", "C-F", "D-G", "D-H", "E-G", "F-G", "F-I", "G-H", "G-I", "H-I"],
  heroes: { aggressive: "I", defensive: "H", ranged: "H", support: "I" },
  monsters: { aggressive: "D", defensive: "G", ranged: "E", support: "B" },
  lootAreas: ["A", "C"],
  printedSpecialAreas: [{ areaId: "B", printed: "红，无字母" }],
  wallNotes: ["上半左右两道粗黑竖条隔开 A–B、B–C 及 D 上段–E、E–F 上段"],
  geometryVerified: true,
};
