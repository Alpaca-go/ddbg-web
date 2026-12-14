import { ruinsRoomTileShape, type ApprovedRuinsRoomTile } from "./ruins-room-tile";

export function placements(
  heroes: ApprovedRuinsRoomTile["deployment"]["heroes"],
  monsters: ApprovedRuinsRoomTile["deployment"]["monsters"],
  loot: readonly string[],
) {
  return [
    ...(["hero", "monster"] as const).flatMap((side) =>
      (["aggressive", "defensive", "ranged", "support"] as const).map((s) => ({
        areaId: (side === "hero" ? heroes : monsters)[s],
        semantic: `${side}_${s}_start`,
        status: "confirmed" as const,
      })),
    ),
    ...loot.map((areaId) => ({
      areaId,
      semantic: "loot_chest",
      status: "confirmed" as const,
    })),
  ];
}
export const edges = (pairs: readonly string[], cornerOnly = false, blocked = false) =>
  pairs.map((pair) => {
    const [from, to] = pair.split("-");
    return { from: from!, to: to!, cornerOnly, blocked };
  });

export function numberedAreas(
  prefix: string,
  capacities: readonly number[],
  high: readonly string[] = [],
) {
  return capacities.map((capacity, i) => ({
    id: `${prefix}${i + 1}`,
    capacity,
    elevation: high.includes(`${prefix}${i + 1}`) ? ("high" as const) : ("normal" as const),
  }));
}
export function approvedTile(input: {
  number: number;
  name: string;
  page: number;
  face: "front" | "back";
  heroes: ApprovedRuinsRoomTile["deployment"]["heroes"];
  monsters: ApprovedRuinsRoomTile["deployment"]["monsters"];
  lootAreas: readonly string[];
  areas: ApprovedRuinsRoomTile["areas"];
  edges: ApprovedRuinsRoomTile["edges"];
  specialRegions: readonly Omit<
    ApprovedRuinsRoomTile["specialRegions"][number],
    "status" | "runtimeReady"
  >[];
  runtimeReady?: true;
}): ApprovedRuinsRoomTile {
  const pageId = `p${String(input.page).padStart(3, "0")}`;
  return ruinsRoomTileShape.parse({
    id: `room_tile:ruins:${String(input.number).padStart(2, "0")}`,
    rawId: `dungeon_tile:${pageId}`,
    roomId: `room:ruins:${String(input.number).padStart(2, "0")}`,
    location: "ruins",
    number: input.number,
    name: input.name,
    source: {
      file: `DD_COREBOX_TILES_${input.face.toUpperCase()}.pdf`,
      page: input.page,
      face: input.face,
    },
    geometryVerified: true,
    usable: input.runtimeReady === true,
    deployment: {
      printReview: "verified",
      heroes: input.heroes,
      monsters: input.monsters,
      lootAreas: input.lootAreas,
      markers: placements(input.heroes, input.monsters, input.lootAreas),
    },
    specialRegions: input.specialRegions.map((r) => ({
      ...r,
      status: "confirmed",
      runtimeReady: input.runtimeReady === true,
    })),
    areas: input.areas,
    edges: input.edges,
    unresolvedMarkers: [],
  });
}
