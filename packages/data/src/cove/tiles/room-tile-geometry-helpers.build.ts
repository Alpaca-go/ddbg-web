import type { CoveRoomTileCatalogEntry } from "./room-tile";
import { coveRoomTileGeometrySchema, type CoveRoomTileGeometry } from "./room-tile-geometry";

type Stances = CoveRoomTileGeometry["deployment"]["heroes"];

type AreaRow = {
  id: string;
  capacity: number;
  elevation?: "low" | "normal" | "high";
};

export type TileGeometryLayer = {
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

export function mergeCoveTileGeometry(
  catalog: CoveRoomTileCatalogEntry,
  layer: TileGeometryLayer,
): CoveRoomTileGeometry {
  const base = {
    ...catalog,
    pendingReview: [],
    deployment: {
      printReview: "verified" as const,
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
    geometryComplete: true as const,
    usable: true as const,
    runtimeReady: true as const,
  };
  return coveRoomTileGeometrySchema.parse(base);
}
