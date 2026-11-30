import { printIcon, printSourceIcon } from "../../shared/print-icons";
import {
  WARRENS_TILES_BACK,
  WARRENS_TILES_FRONT,
  warrensRoomTileGeometryFileSchema,
  warrensRoomTileSchema,
  type WarrensRoomTile,
} from "./room-tile";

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

function edges(passages: readonly string[], corners: readonly string[] = []) {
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

function areas(
  rows: readonly { id: string; capacity: number; elevation?: "low" | "normal" | "high" }[],
) {
  return rows.map((row) => ({
    id: row.id,
    capacity: row.capacity,
    elevation: row.elevation ?? "normal",
    ...(row.capacity === 0 ? { zeroCapacity: true as const } : {}),
  }));
}

function orangeStar(areaId: string) {
  return {
    areaId,
    iconId: ORANGE_STAR,
    effect: "printedOrangeStar" as const,
    status: "confirmed" as const,
    printedText: "印刷橙星，未见区上字母；房间卡效果绑定待确认",
    runtimeReady: false as const,
  };
}

function greenStar(areaId: string) {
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

function tile(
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

const APPROVED_TILES: readonly WarrensRoomTile[] = [
  tile({
    id: "room_tile:warrens:01",
    roomId: "room:warrens:01",
    number: 1,
    name: "Putrid Cellar",
    geometryVerified: true,
    geometryComplete: true,
    pendingReview: [],
    heroes: { aggressive: "F", defensive: "H", ranged: "H", support: "F" },
    monsters: { aggressive: "A", defensive: "B", ranged: "D", support: "D" },
    lootAreas: ["G"],
    areas: areas([
      { id: "A", capacity: 5 },
      { id: "B", capacity: 5 },
      { id: "C", capacity: 3 },
      { id: "D", capacity: 4 },
      { id: "E", capacity: 3 },
      { id: "F", capacity: 3 },
      { id: "G", capacity: 3 },
      { id: "H", capacity: 3 },
    ]),
    edges: edges(["A-C", "A-D", "B-D", "B-E", "C-F", "D-G", "E-H"]),
    necroticFungusAreas: [],
    zeroCapacityAreas: [],
    specialRegions: [orangeStar("A"), orangeStar("B"), orangeStar("D")],
    wallNotes: ["顶中 / 左 / 右通高粗黑隔开 A–B、C–D、D–E、F–G、G–H"],
  }),
  tile({
    id: "room_tile:warrens:02",
    roomId: "room:warrens:02",
    number: 2,
    name: "The Sewage",
    geometryVerified: true,
    geometryComplete: true,
    pendingReview: [],
    heroes: { aggressive: "I", defensive: "I", ranged: "K", support: "I" },
    monsters: { aggressive: "D", defensive: "D", ranged: "B", support: "A" },
    lootAreas: ["C"],
    areas: areas([
      { id: "A", capacity: 3 },
      { id: "B", capacity: 2, elevation: "high" },
      { id: "C", capacity: 2 },
      { id: "D", capacity: 3 },
      { id: "E", capacity: 4 },
      { id: "F", capacity: 3 },
      { id: "G", capacity: 4 },
      { id: "H", capacity: 2, elevation: "high" },
      { id: "I", capacity: 4 },
      { id: "J", capacity: 5 },
      { id: "K", capacity: 3 },
    ]),
    edges: edges(
      ["A-B", "A-D", "B-E", "C-F", "D-G", "E-F", "E-G", "E-H", "E-J", "F-H", "G-I", "H-K", "J-K"],
      ["G-H", "G-J"],
    ),
    necroticFungusAreas: [],
    zeroCapacityAreas: [],
    specialRegions: [orangeStar("E"), orangeStar("F"), orangeStar("G"), orangeStar("J")],
    wallNotes: ["格栅带粗黑中断并入 G；J 为 L 形"],
  }),
  tile({
    id: "room_tile:warrens:03",
    roomId: "room:warrens:03",
    number: 3,
    name: "Infected Storage",
    geometryVerified: true,
    geometryComplete: true,
    pendingReview: [],
    heroes: { aggressive: "A", defensive: "J", ranged: "A", support: "J" },
    monsters: { aggressive: "I", defensive: "E", ranged: "H", support: "F" },
    lootAreas: ["B"],
    areas: areas([
      { id: "A", capacity: 2 },
      { id: "B", capacity: 3 },
      { id: "C", capacity: 2 },
      { id: "D", capacity: 3 },
      { id: "E", capacity: 3 },
      { id: "F", capacity: 3 },
      { id: "G", capacity: 3 },
      { id: "H", capacity: 3 },
      { id: "I", capacity: 4 },
      { id: "J", capacity: 2 },
      { id: "K", capacity: 4 },
    ]),
    edges: edges([
      "A-D",
      "B-E",
      "C-F",
      "D-E",
      "E-F",
      "D-G",
      "F-H",
      "G-I",
      "G-J",
      "I-H",
      "I-K",
      "H-K",
      "J-K",
    ]),
    necroticFungusAreas: [],
    zeroCapacityAreas: [],
    specialRegions: [orangeStar("C")],
    wallNotes: ["中横粗黑不到右列；H 顶与 G 顶对齐"],
  }),
  tile({
    id: "room_tile:warrens:04",
    roomId: "room:warrens:04",
    number: 4,
    name: "Experiment Deposit",
    geometryVerified: true,
    geometryComplete: true,
    pendingReview: [],
    heroes: { aggressive: "A", defensive: "A", ranged: "J", support: "L" },
    monsters: { aggressive: "K", defensive: "F", ranged: "F", support: "H" },
    lootAreas: ["C", "D"],
    areas: areas([
      { id: "A", capacity: 2 },
      { id: "B", capacity: 3, elevation: "high" },
      { id: "C", capacity: 2 },
      { id: "D", capacity: 2 },
      { id: "E", capacity: 2 },
      { id: "F", capacity: 4 },
      { id: "G", capacity: 3 },
      { id: "H", capacity: 2 },
      { id: "I", capacity: 4 },
      { id: "J", capacity: 2 },
      { id: "K", capacity: 4 },
      { id: "L", capacity: 2 },
    ]),
    edges: edges([
      "A-B",
      "B-C",
      "C-D",
      "A-E",
      "B-F",
      "C-F",
      "E-F",
      "F-G",
      "E-H",
      "F-I",
      "G-I",
      "H-I",
      "H-J",
      "I-K",
      "J-K",
      "K-L",
    ]),
    necroticFungusAreas: [],
    zeroCapacityAreas: [],
    specialRegions: [orangeStar("G")],
    wallNotes: ["右列上下粗黑隔开 D–G、G–L"],
  }),
  tile({
    id: "room_tile:warrens:05",
    roomId: "room:warrens:05",
    number: 5,
    name: "Dumped Shinies",
    geometryVerified: true,
    geometryComplete: true,
    pendingReview: [],
    heroes: { aggressive: "I", defensive: "I", ranged: "I", support: "I" },
    monsters: { aggressive: "E", defensive: "F", ranged: "A", support: "C" },
    lootAreas: [],
    areas: areas([
      { id: "A", capacity: 2, elevation: "high" },
      { id: "B", capacity: 2, elevation: "low" },
      { id: "C", capacity: 2, elevation: "high" },
      { id: "D", capacity: 4, elevation: "low" },
      { id: "E", capacity: 4 },
      { id: "F", capacity: 4 },
      { id: "G", capacity: 3 },
      { id: "H", capacity: 3 },
      { id: "I", capacity: 4 },
    ]),
    edges: edges(["A-D", "B-D", "C-D", "D-E", "D-F", "E-F", "E-G", "F-H", "G-I", "H-I"]),
    necroticFungusAreas: [],
    zeroCapacityAreas: [],
    specialRegions: [orangeStar("B"), greenStar("B"), orangeStar("D")],
    wallNotes: ["顶排 A/B/C 短竖缝不共边"],
  }),
  tile({
    id: "room_tile:warrens:06",
    roomId: "room:warrens:06",
    number: 6,
    name: "Rusted Armory",
    geometryVerified: true,
    geometryComplete: true,
    pendingReview: [],
    heroes: { aggressive: "H", defensive: "H", ranged: "H", support: "H" },
    monsters: { aggressive: "D", defensive: "F", ranged: "B", support: "G" },
    lootAreas: ["A", "C", "I"],
    areas: areas([
      { id: "A", capacity: 2 },
      { id: "B", capacity: 4 },
      { id: "C", capacity: 2 },
      { id: "D", capacity: 4 },
      { id: "E", capacity: 4 },
      { id: "F", capacity: 4 },
      { id: "G", capacity: 3 },
      { id: "H", capacity: 4 },
      { id: "I", capacity: 3 },
    ]),
    edges: edges(["A-D", "D-G", "B-E", "E-H", "C-F", "F-I", "D-E", "E-F"]),
    necroticFungusAreas: [],
    zeroCapacityAreas: [],
    specialRegions: [orangeStar("D"), orangeStar("F"), orangeStar("G"), orangeStar("I")],
    wallNotes: ["中排竖粗黑中断，D–E、E–F 共细边"],
  }),
  tile({
    id: "room_tile:warrens:07",
    roomId: "room:warrens:07",
    number: 7,
    name: "Swinery",
    geometryVerified: true,
    geometryComplete: true,
    pendingReview: [],
    heroes: { aggressive: "H", defensive: "G", ranged: "G", support: "G" },
    monsters: { aggressive: "D", defensive: "I", ranged: "A", support: "C" },
    lootAreas: ["C", "F", "H"],
    areas: areas([
      { id: "A", capacity: 3 },
      { id: "B", capacity: 3 },
      { id: "C", capacity: 4 },
      { id: "D", capacity: 3 },
      { id: "E", capacity: 3 },
      { id: "F", capacity: 3 },
      { id: "G", capacity: 3 },
      { id: "H", capacity: 3 },
      { id: "I", capacity: 4 },
    ]),
    edges: edges(["A-B", "B-C", "A-D", "B-E", "D-E", "E-G", "E-H", "F-I", "G-H", "H-I"]),
    necroticFungusAreas: [],
    zeroCapacityAreas: [],
    specialRegions: [orangeStar("A"), orangeStar("C"), orangeStar("D"), orangeStar("I")],
    wallNotes: ["F 左上 ┐ 形粗黑，C–F 不共边"],
  }),
  tile({
    id: "room_tile:warrens:08",
    roomId: "room:warrens:08",
    number: 8,
    name: "The Gutter",
    geometryVerified: true,
    geometryComplete: true,
    pendingReview: [],
    heroes: { aggressive: "F", defensive: "B", ranged: "F", support: "G" },
    monsters: { aggressive: "A", defensive: "B", ranged: "A", support: "B" },
    lootAreas: ["B", "G"],
    areas: areas([
      { id: "A", capacity: 4 },
      { id: "B", capacity: 4 },
      { id: "C", capacity: 3 },
      { id: "D", capacity: 3, elevation: "low" },
      { id: "E", capacity: 3 },
      { id: "F", capacity: 4 },
      { id: "G", capacity: 4 },
    ]),
    edges: edges(["A-C", "C-F", "B-E", "E-G", "C-D", "D-E"]),
    necroticFungusAreas: [],
    zeroCapacityAreas: [],
    specialRegions: [orangeStar("D")],
    wallNotes: ["十字粗黑带左右臂；B 同格英雄防御与怪物支援"],
  }),
  tile({
    id: "room_tile:warrens:09",
    roomId: "room:warrens:09",
    number: 9,
    name: "Foul Throne",
    geometryVerified: true,
    geometryComplete: true,
    pendingReview: [],
    heroes: { aggressive: "F", defensive: "D", ranged: "G", support: "G" },
    monsters: { aggressive: "B", defensive: "B", ranged: "F", support: "D" },
    lootAreas: ["C"],
    areas: areas([
      { id: "A", capacity: 3 },
      { id: "B", capacity: 4 },
      { id: "C", capacity: 2 },
      { id: "D", capacity: 4 },
      { id: "E", capacity: 4 },
      { id: "F", capacity: 3, elevation: "high" },
      { id: "G", capacity: 4 },
      { id: "H", capacity: 3 },
    ]),
    edges: edges(["A-B", "A-E", "B-C", "C-D", "E-F", "E-G", "F-G", "D-H", "G-H"]),
    necroticFungusAreas: [],
    zeroCapacityAreas: [],
    specialRegions: [orangeStar("F")],
    wallNotes: ["原 I 并入 G（┐ 形）；高地 F 在 B 下粗黑之后"],
  }),
  tile({
    id: "room_tile:warrens:10",
    roomId: "room:warrens:10",
    number: 10,
    name: "Swine Prince Room",
    geometryVerified: true,
    geometryComplete: true,
    pendingReview: [],
    heroes: { aggressive: "G", defensive: "D", ranged: "G", support: "D" },
    monsters: { aggressive: "B", defensive: "B", ranged: "B", support: "B" },
    lootAreas: [],
    areas: areas([
      { id: "A", capacity: 3 },
      { id: "B", capacity: 4 },
      { id: "C", capacity: 3 },
      { id: "D", capacity: 3 },
      { id: "E", capacity: 4 },
      { id: "F", capacity: 3 },
      { id: "G", capacity: 4 },
      { id: "H", capacity: 3 },
    ]),
    edges: edges(
      ["A-B", "A-D", "B-E", "B-F", "C-F", "D-E", "E-F", "E-G", "E-H", "F-G", "G-H"],
      ["A-E"],
    ),
    necroticFungusAreas: [],
    zeroCapacityAreas: [],
    specialRegions: [orangeStar("E"), orangeStar("F")],
    wallNotes: ["Boss 面；原 I 并入 G；左下 L 形粗黑"],
  }),
  tile({
    id: "room_tile:warrens:11",
    roomId: "room:warrens:11",
    number: 11,
    name: "Flesh Room",
    geometryVerified: true,
    geometryComplete: true,
    pendingReview: [],
    heroes: { aggressive: "I", defensive: "H", ranged: "J", support: "C" },
    monsters: { aggressive: "G", defensive: "A", ranged: "F", support: "B" },
    lootAreas: [],
    areas: areas([
      { id: "A", capacity: 4 },
      { id: "B", capacity: 2, elevation: "high" },
      { id: "C", capacity: 3 },
      { id: "D", capacity: 3 },
      { id: "E", capacity: 3 },
      { id: "F", capacity: 3 },
      { id: "G", capacity: 3 },
      { id: "H", capacity: 4 },
      { id: "I", capacity: 3 },
      { id: "J", capacity: 3 },
      { id: "K", capacity: 2, elevation: "high" },
    ]),
    edges: edges([
      "A-B",
      "A-E",
      "A-F",
      "B-C",
      "C-D",
      "C-G",
      "D-G",
      "D-J",
      "E-F",
      "E-H",
      "F-G",
      "F-H",
      "G-I",
      "H-K",
      "I-J",
      "I-K",
    ]),
    necroticFungusAreas: [],
    zeroCapacityAreas: [],
    specialRegions: [],
    wallNotes: ["Boss 面；Kyries 改定 G 怪物攻击、I 英雄攻击"],
  }),
  tile({
    id: "room_tile:warrens:12",
    roomId: "room:warrens:12",
    number: 12,
    name: "Brigand Vvulf Room",
    geometryVerified: true,
    geometryComplete: true,
    pendingReview: [],
    heroes: { aggressive: "C", defensive: "B", ranged: "C", support: "B" },
    monsters: { aggressive: "F", defensive: "F", ranged: "G", support: "A" },
    lootAreas: [],
    areas: areas([
      { id: "A", capacity: 4 },
      { id: "B", capacity: 5 },
      { id: "C", capacity: 4 },
      { id: "D", capacity: 3 },
      { id: "E", capacity: 4 },
      { id: "F", capacity: 4 },
      { id: "G", capacity: 3 },
    ]),
    edges: edges(["A-B", "B-C", "B-E", "D-E", "E-F", "E-G"]),
    necroticFungusAreas: [],
    zeroCapacityAreas: [],
    specialRegions: [orangeStar("E")],
    wallNotes: ["Boss 面；E 为 Π 形包 F；B 容量 5"],
  }),
];

export function buildWarrensRoomTiles() {
  return warrensRoomTileGeometryFileSchema.parse({
    schema: "ddbg-warrens-room-tile-geometry-v0",
    category: "warrens_room_tile_geometry",
    tiles: APPROVED_TILES,
  });
}

export function assertWarrensTilesPackIsolated() {
  for (const tile of APPROVED_TILES) {
    if (tile.location !== "warrens" || !tile.roomId.startsWith("room:warrens:"))
      throw new Error("Warrens 板块地点命名空间漂移");
  }
}
