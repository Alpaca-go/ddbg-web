import type { TileGeometryLayer } from "./room-tile-geometry-helpers.build";

export const cove07RoomTileLayer: TileGeometryLayer = {
  areas: [
    { id: "A", capacity: 2 },
    { id: "B", capacity: 4 },
    { id: "C", capacity: 4 },
    { id: "D", capacity: 3 },
    { id: "E", capacity: 3 },
    { id: "F", capacity: 3 },
    { id: "G", capacity: 4 },
    { id: "H", capacity: 2 },
    { id: "I", capacity: 3 },
    { id: "J", capacity: 2 },
    { id: "K", capacity: 2 },
    { id: "L", capacity: 4 },
  ],
  edgePairs: ["A-D", "B-E", "C-E", "C-I", "D-G", "E-G", "F-G", "F-J", "G-H", "H-L", "J-K"],
  heroes: { aggressive: "L", defensive: "L", ranged: "L", support: "L" },
  monsters: { aggressive: "G", defensive: "D", ranged: "F", support: "B" },
  lootAreas: ["A", "C", "F"],
  printedSpecialAreas: [
    { areaId: "B", printed: "绿，无字母" },
    { areaId: "D", printed: "绿，无字母" },
    { areaId: "I", printed: "绿，无字母" },
    { areaId: "K", printed: "绿，无字母" },
  ],
  wallNotes: ["左上通道、右上窄竖条、左中横条、中右曲尺与底中空区粗黑"],
  geometryVerified: true,
};
