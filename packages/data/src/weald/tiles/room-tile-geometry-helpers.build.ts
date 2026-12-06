import { printIcon, printSourceIcon } from "../../shared/print-icons";
import { wealdRoomTileSchema, type WealdRoomTile } from "./room-tile-geometry";

const MARKER = {
  hero_aggressive_start: printSourceIcon(
    "extension/weald/raw/dungeon_tile.json:dungeon_tile:weald:p001:front:46",
  ),
  hero_defensive_start: printSourceIcon(
    "extension/weald/raw/dungeon_tile.json:dungeon_tile:weald:p001:front:47",
  ),
  hero_ranged_start: printSourceIcon(
    "extension/weald/raw/dungeon_tile.json:dungeon_tile:weald:p001:front:48",
  ),
  hero_support_start: printSourceIcon(
    "extension/weald/raw/dungeon_tile.json:dungeon_tile:weald:p001:front:49",
  ),
  monster_aggressive_start: printSourceIcon(
    "extension/weald/raw/dungeon_tile.json:dungeon_tile:weald:p001:front:54",
  ),
  monster_defensive_start: printSourceIcon(
    "extension/weald/raw/dungeon_tile.json:dungeon_tile:weald:p001:front:15",
  ),
  monster_ranged_start: printIcon("stance_ranged_monster_slot", 808),
  monster_support_start: printIcon("stance_support_monster_slot", 216),
  loot_chest: printSourceIcon(
    "extension/weald/raw/dungeon_tile.json:dungeon_tile:weald:p001:front:38",
  ),
} as const;

export const ORANGE_STAR = printSourceIcon(
  "extension/weald/raw/room.json:room:weald:p004:front:30",
);

type Stance = WealdRoomTile["deployment"]["heroes"];
type Monsters = WealdRoomTile["deployment"]["monsters"];

function markers(heroes: Stance, monsters: Monsters, loot: readonly string[]) {
  return [
    ...(["hero", "monster"] as const).flatMap((side) =>
      (["aggressive", "defensive", "ranged", "support"] as const).map((s) => {
        const semantic = `${side}_${s}_start` as keyof typeof MARKER;
        return {
          areaId: (side === "hero" ? heroes : monsters)[s],
          iconId: MARKER[semantic],
          semantic,
          status: "confirmed" as const,
        };
      }),
    ),
    ...loot.map((areaId) => ({
      areaId,
      iconId: MARKER.loot_chest,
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
    usable: false,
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
