import {
  WARRENS_TILES_BACK,
  WARRENS_TILES_FRONT,
  warrensRoomTileSchema,
  type WarrensRoomTile,
} from "./room-tile-geometry";

type Stance = WarrensRoomTile["deployment"]["heroes"];
type Monsters = WarrensRoomTile["deployment"]["monsters"];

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
  return [
    ...passages.map((pair) => {
      const [from, to] = pair.split("-");
      return { from: from!, to: to!, cornerOnly: false, blocked: false };
    }),
    ...corners.map((pair) => {
      const [from, to] = pair.split("-");
      return { from: from!, to: to!, cornerOnly: true, blocked: false };
    }),
  ];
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

export function orangeStar(areaId: string) {
  return {
    areaId,
    effect: "printedOrangeStar" as const,
    status: "confirmed" as const,
    printedText: "印刷橙星，未见区上字母；房间卡效果绑定待确认",
    runtimeReady: false as const,
  };
}

export function greenStar(areaId: string) {
  return {
    areaId,
    effect: "printedGreenStar" as const,
    status: "confirmed" as const,
    printedText: "印刷绿星，未见区上字母；房间卡效果绑定待确认",
    runtimeReady: false as const,
  };
}

function sourceFor(number: number): WarrensRoomTile["source"] {
  const page = Math.ceil(number / 2);
  const face = number % 2 === 1 ? "front" : "back";
  return {
    file: face === "front" ? WARRENS_TILES_FRONT : WARRENS_TILES_BACK,
    page,
    face,
  };
}

export function tile(
  input: Omit<
    WarrensRoomTile,
    "location" | "usable" | "unresolvedMarkers" | "deployment" | "source" | "rawId"
  > & {
    heroes: Stance;
    monsters: Monsters;
    lootAreas: readonly string[];
  },
): WarrensRoomTile {
  const { heroes, monsters, lootAreas, number, ...rest } = input;
  return warrensRoomTileSchema.parse({
    ...rest,
    number,
    location: "warrens",
    usable: true,
    source: sourceFor(number),
    rawId: `dungeon_tile:warrens:p${String(Math.ceil(number / 2)).padStart(3, "0")}`,
    unresolvedMarkers: [],
    deployment: {
      printReview: "verified",
      heroes,
      monsters,
      lootAreas: [...lootAreas],
      markers: markers(heroes, monsters, lootAreas),
    },
    ...(number >= 10 ? { boss: true, poolEligible: false } : {}),
  });
}
