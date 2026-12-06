import { printIcon, printSourceIcon } from "../../shared/print-icons";
import {
  WARRENS_TILES_BACK,
  WARRENS_TILES_FRONT,
  warrensRoomTileSchema,
  type WarrensRoomTile,
} from "./room-tile-geometry";

/** 词典已登记的通用姿态位图标（待 Warrens dungeon_tile 逐面 Pin 后可替换）。 */
const MARKER = {
  hero_aggressive_start: printIcon("start_hero_aggressive", 184),
  hero_defensive_start: printIcon("start_hero_defensive", 220),
  hero_ranged_start: printIcon("start_hero_ranged", 88),
  hero_support_start: printIcon("start_hero_support", 306),
  monster_aggressive_start: printIcon("stance_aggressive_monster_slot", 41),
  monster_defensive_start: printIcon("stance_defensive_monster_slot", 38),
  monster_ranged_start: printIcon("stance_ranged_monster_slot", 808),
  monster_support_start: printIcon("stance_support_monster_slot", 216),
  loot_chest: printIcon("loot_token_placement", 65),
} as const;

/**
 * 印刷橙星 / 绿星（词典来源暂借 Weald 同形图标；仅登记颜色事实，不绑定房间效果）。
 * 待 Warrens room / dungeon_tile 逐面 Pin 后可改回 extension/warrens 来源。
 */
const ORANGE_STAR = printSourceIcon("extension/weald/raw/room.json:room:weald:p004:front:30");
const GREEN_STAR = printSourceIcon(
  "extension/weald/raw/monster_medium.json:monster_medium:weald:p012:front:26",
);

type Stance = WarrensRoomTile["deployment"]["heroes"];
type Monsters = WarrensRoomTile["deployment"]["monsters"];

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
    iconId: ORANGE_STAR,
    effect: "printedOrangeStar" as const,
    status: "confirmed" as const,
    printedText: "印刷橙星，未见区上字母；房间卡效果绑定待确认",
    runtimeReady: false as const,
  };
}

export function greenStar(areaId: string) {
  return {
    areaId,
    iconId: GREEN_STAR,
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
    "location" | "usable" | "unresolvedMarkers" | "deployment" | "source" | "ruling" | "rawId"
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
    usable: false,
    ruling: "R-048",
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
