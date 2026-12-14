import { wealdRoomTileSchema, type WealdRoomTile } from "./room-tile-geometry";

type Stance = WealdRoomTile["deployment"]["heroes"];
type Monsters = WealdRoomTile["deployment"]["monsters"];

function markers(heroes: Stance, monsters: Monsters, loot: readonly string[]) {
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

export function edges(passages: readonly string[], corners: readonly string[] = []) {
  const list = [
    ...passages.map((pair) => {
      const [from, to] = pair.split("-");
      return { from: from!, to: to!, cornerOnly: false, blocked: false };
    }),
    ...corners.map((pair) => {
      const [from, to] = pair.split("-");
      return { from: from!, to: to!, cornerOnly: true, blocked: false };
    }),
  ];
  return list;
}

export function areas(
  rows: readonly { id: string; capacity: number; elevation?: "low" | "normal" | "high" }[],
) {
  return rows.map((row) => ({
    id: row.id,
    capacity: row.capacity,
    elevation: row.elevation ?? "normal",
    ...(row.capacity === 0 ? { zeroCapacity: true as const } : {}),
  }));
}

export function tile(
  input: Omit<WealdRoomTile, "location" | "usable" | "unresolvedMarkers" | "deployment"> & {
    heroes: Stance;
    monsters: Monsters;
    lootAreas: readonly string[];
  },
): WealdRoomTile {
  const { heroes, monsters, lootAreas, ...rest } = input;
  return wealdRoomTileSchema.parse({
    ...rest,
    location: "weald",
    usable: true,
    unresolvedMarkers: [],
    deployment: {
      printReview: "verified",
      heroes,
      monsters,
      lootAreas: [...lootAreas],
      markers: markers(heroes, monsters, lootAreas),
    },
  });
}
