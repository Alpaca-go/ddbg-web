import { rawFileSchema } from "../../shared/extract/raw";
import { readDataJson } from "../../shared/write-files";
import { buildCoveRoomTiles } from "./room-tile.build";
import { buildCoveRooms } from "../rooms/room.build";
import type { CoveRoomTileCatalogEntry } from "./room-tile";
import {
  coveRoomTileGeometryFileSchema,
  coveRoomTileGeometrySchema,
  type CoveRoomTileGeometry,
} from "./room-tile-geometry";

const REVIEW_NOTE =
  "Cove 板块几何 v3 审阅稿（2026-11-29）已录入 areas/edges/部署，待 Kyries 对照 PDF 终核";

type Stances = CoveRoomTileGeometry["deployment"]["heroes"];

type AreaRow = {
  id: string;
  capacity: number;
  elevation?: "low" | "normal" | "high";
};

type TileGeometryLayer = {
  areas: readonly AreaRow[];
  edgePairs: readonly string[];
  heroes: Stances;
  monsters: Stances;
  lootAreas: readonly string[];
  zeroCapacityAreas?: readonly string[];
  printedSpecialAreas?: readonly { areaId: string; printed: string }[];
  wallNotes?: readonly string[];
  geometryVerified?: boolean;
};

function edges(pairs: readonly string[]) {
  const seen = new Set<string>();
  const list: CoveRoomTileGeometry["edges"] = [];
  for (const pair of pairs) {
    const [from, to] = pair.split("-");
    if (!from || !to) throw new Error(`无效邻接：${pair}`);
    const key = [from, to].sort().join(":");
    if (seen.has(key)) continue;
    seen.add(key);
    list.push({ from, to, cornerOnly: false, blocked: false });
  }
  return list;
}

function areas(rows: readonly AreaRow[]) {
  return rows.map((row) => ({
    id: row.id,
    capacity: row.capacity,
    elevation: row.elevation ?? "normal",
    ...(row.capacity === 0 ? { zeroCapacity: true as const } : {}),
  }));
}

function mergeTile(
  catalog: CoveRoomTileCatalogEntry,
  layer: TileGeometryLayer,
): CoveRoomTileGeometry {
  const base = {
    ...catalog,
    pendingReview: [...catalog.pendingReview, REVIEW_NOTE],
    deployment: {
      printReview: "pending" as const,
      heroes: layer.heroes,
      monsters: layer.monsters,
      lootAreas: [...layer.lootAreas],
      markers: [],
    },
    areas: areas(layer.areas),
    edges: edges(layer.edgePairs),
    zeroCapacityAreas: [...(layer.zeroCapacityAreas ?? [])],
    printedSpecialAreas: [...(layer.printedSpecialAreas ?? [])],
    wallNotes: [...(layer.wallNotes ?? [])],
    unresolvedMarkers: [],
    geometryVerified: layer.geometryVerified ?? false,
    geometryComplete: false as const,
    usable: false as const,
    runtimeReady: false as const,
  };
  return coveRoomTileGeometrySchema.parse(base);
}

/** 《Cove板块几何已填提案-2026-11-29-v3》逐面逻辑几何。 */
const GEOMETRY_BY_NUMBER: Readonly<Record<number, TileGeometryLayer>> = {
  1: {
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
  },
  2: {
    areas: [
      { id: "A", capacity: 3 },
      { id: "B", capacity: 5 },
      { id: "C", capacity: 4 },
      { id: "D", capacity: 2, elevation: "high" },
      { id: "E", capacity: 4 },
      { id: "F", capacity: 3 },
      { id: "G", capacity: 2 },
      { id: "H", capacity: 3 },
      { id: "I", capacity: 4 },
      { id: "J", capacity: 2 },
    ],
    edgePairs: [
      "A-B",
      "A-C",
      "C-E",
      "C-F",
      "D-F",
      "D-G",
      "E-F",
      "E-I",
      "F-G",
      "F-I",
      "G-H",
      "G-I",
      "H-I",
      "H-J",
      "I-J",
    ],
    heroes: { aggressive: "E", defensive: "I", ranged: "C", support: "I" },
    monsters: { aggressive: "G", defensive: "F", ranged: "D", support: "D" },
    lootAreas: ["B", "J"],
    printedSpecialAreas: [
      { areaId: "C", printed: "橙，A" },
      { areaId: "E", printed: "橙，A" },
      { areaId: "I", printed: "橙，A" },
      { areaId: "J", printed: "橙，A" },
    ],
    wallNotes: ["环绕高地 D 的连通 U/C 形粗黑空区"],
    geometryVerified: true,
  },
  3: {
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
  },
  4: {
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
  },
  5: {
    areas: [
      { id: "A", capacity: 0 },
      { id: "B", capacity: 2 },
      { id: "C", capacity: 2 },
      { id: "D", capacity: 0 },
      { id: "E", capacity: 2 },
      { id: "F", capacity: 3, elevation: "high" },
      { id: "G", capacity: 2 },
      { id: "H", capacity: 5 },
      { id: "I", capacity: 5 },
      { id: "J", capacity: 3 },
      { id: "K", capacity: 3 },
      { id: "L", capacity: 3 },
    ],
    edgePairs: [
      "A-B",
      "A-E",
      "B-C",
      "C-D",
      "D-G",
      "E-H",
      "F-H",
      "F-I",
      "G-I",
      "H-I",
      "H-J",
      "H-K",
      "I-K",
      "I-L",
      "J-K",
      "K-L",
    ],
    heroes: { aggressive: "L", defensive: "J", ranged: "J", support: "L" },
    monsters: { aggressive: "E", defensive: "K", ranged: "F", support: "G" },
    lootAreas: ["B"],
    zeroCapacityAreas: ["A", "D"],
    printedSpecialAreas: [
      { areaId: "B", printed: "橙，B（与审阅区号巧合）" },
      { areaId: "C", printed: "绿，无字母" },
      { areaId: "H", printed: "橙，A" },
      { areaId: "I", printed: "橙，A" },
    ],
    wallNotes: ["环绕高地 F 的宽 C/横条粗黑"],
    geometryVerified: true,
  },
  6: {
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
  },
  7: {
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
  },
  8: {
    areas: [
      { id: "A", capacity: 2 },
      { id: "B", capacity: 3 },
      { id: "C", capacity: 3 },
      { id: "D", capacity: 3, elevation: "high" },
      { id: "E", capacity: 4 },
      { id: "F", capacity: 3, elevation: "high" },
      { id: "G", capacity: 3 },
      { id: "H", capacity: 4 },
      { id: "I", capacity: 3 },
      { id: "J", capacity: 3 },
      { id: "K", capacity: 4 },
      { id: "L", capacity: 3 },
    ],
    edgePairs: [
      "A-D",
      "B-C",
      "B-E",
      "C-F",
      "D-E",
      "D-G",
      "E-F",
      "E-H",
      "F-I",
      "G-H",
      "G-J",
      "H-I",
      "H-K",
      "I-L",
      "J-K",
      "K-L",
    ],
    heroes: { aggressive: "K", defensive: "K", ranged: "K", support: "K" },
    monsters: { aggressive: "I", defensive: "B", ranged: "D", support: "F" },
    lootAreas: ["A", "C"],
    printedSpecialAreas: [
      { areaId: "B", printed: "橙，A" },
      { areaId: "D", printed: "橙，B（印刷字母，非审阅区号）" },
      { areaId: "E", printed: "橙，A" },
      { areaId: "F", printed: "橙，B（印刷字母，非审阅区号）" },
      { areaId: "G", printed: "橙，A" },
      { areaId: "H", printed: "橙，A" },
      { areaId: "I", printed: "橙，A" },
      { areaId: "J", printed: "橙，A" },
      { areaId: "K", printed: "橙，A" },
      { areaId: "L", printed: "橙，A" },
    ],
    wallNotes: ["上排竖条、下中矩形与更高矩形粗黑；K 左上角黑填充仅阻断 G–K"],
    geometryVerified: true,
  },
  9: {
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
  },
  10: {
    areas: [
      { id: "A", capacity: 3 },
      { id: "B", capacity: 3 },
      { id: "C", capacity: 3 },
      { id: "D", capacity: 3 },
      { id: "E", capacity: 3 },
      { id: "F", capacity: 2 },
      { id: "G", capacity: 3 },
      { id: "H", capacity: 5 },
      { id: "I", capacity: 3 },
      { id: "J", capacity: 4 },
    ],
    edgePairs: [
      "A-B",
      "A-D",
      "B-C",
      "B-E",
      "C-F",
      "D-G",
      "E-H",
      "F-I",
      "G-H",
      "G-J",
      "H-I",
      "H-J",
      "I-J",
    ],
    heroes: { aggressive: "B", defensive: "A", ranged: "B", support: "C" },
    monsters: { aggressive: "J", defensive: "J", ranged: "J", support: "J" },
    lootAreas: [],
    printedSpecialAreas: [{ areaId: "H", printed: "橙/红，无字母" }],
    wallNotes: ["第二排两道竖条与左下/右下角粗黑"],
    geometryVerified: true,
  },
  11: {
    areas: [
      { id: "A", capacity: 4 },
      { id: "B", capacity: 3 },
      { id: "C", capacity: 2 },
      { id: "D", capacity: 3 },
      { id: "E", capacity: 3 },
      { id: "F", capacity: 3 },
      { id: "G", capacity: 4 },
      { id: "H", capacity: 3 },
      { id: "I", capacity: 2 },
      { id: "J", capacity: 3 },
      { id: "K", capacity: 3 },
    ],
    edgePairs: [
      "A-B",
      "A-F",
      "B-D",
      "C-E",
      "D-E",
      "D-G",
      "E-H",
      "F-G",
      "F-I",
      "G-H",
      "G-J",
      "H-K",
      "I-J",
    ],
    heroes: { aggressive: "J", defensive: "A", ranged: "A", support: "E" },
    monsters: { aggressive: "G", defensive: "H", ranged: "F", support: "D" },
    lootAreas: ["K"],
    printedSpecialAreas: [
      { areaId: "C", printed: "绿，无字母" },
      { areaId: "I", printed: "绿，无字母" },
    ],
    wallNotes: ["右上竖条、第二排中左竖条、底排中右竖条粗黑"],
    geometryVerified: true,
  },
  12: {
    areas: [
      { id: "A", capacity: 3 },
      { id: "B", capacity: 4 },
      { id: "C", capacity: 3 },
      { id: "D", capacity: 4 },
      { id: "E", capacity: 3 },
      { id: "F", capacity: 3 },
      { id: "G", capacity: 4 },
      { id: "H", capacity: 2 },
      { id: "I", capacity: 3 },
      { id: "J", capacity: 4 },
    ],
    edgePairs: [
      "A-B",
      "A-D",
      "B-C",
      "B-E",
      "C-F",
      "D-E",
      "D-I",
      "E-F",
      "E-G",
      "F-H",
      "G-H",
      "G-J",
      "H-J",
      "I-J",
    ],
    heroes: { aggressive: "B", defensive: "A", ranged: "B", support: "C" },
    monsters: { aggressive: "J", defensive: "J", ranged: "G", support: "G" },
    lootAreas: ["H"],
    printedSpecialAreas: [
      { areaId: "G", printed: "橙/红，无字母" },
      { areaId: "H", printed: "橙/红，无字母" },
      { areaId: "J", printed: "橙/红，无字母" },
    ],
    wallNotes: ["互不相连的左竖长空区与右中空区；左阻断 D–G，右阻断 G–F"],
    geometryVerified: true,
  },
};

export function buildCoveRoomTileGeometry() {
  const rooms = buildCoveRooms(
    rawFileSchema.parse(readDataJson("extract/extension/cove/raw/room.json")),
  ).cards;
  const catalog = buildCoveRoomTiles(
    rawFileSchema.parse(readDataJson("extract/extension/cove/raw/dungeon_tile.json")),
    rooms,
  );
  const tiles = catalog.tiles.map((entry) => {
    const layer = GEOMETRY_BY_NUMBER[entry.number];
    if (!layer) throw new Error(`缺少 Cove ${entry.number} 号板块几何层`);
    return mergeTile(entry, layer);
  });
  return coveRoomTileGeometryFileSchema.parse({
    schema: "ddbg-cove-room-tile-geometry-v0",
    category: "cove_room_tile_geometry",
    reviewDocument: "docs/reviews/Cove板块几何已填提案-2026-11-29-v3.md",
    tiles,
  });
}
