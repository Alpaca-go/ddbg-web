import { edges, areas, tile, ORANGE_STAR } from "./room-tile-geometry-helpers.build";
import { WEALD_TILES_FRONT } from "./room-tile-geometry";

export const weald01RoomTile = tile({
  id: "room_tile:weald:01",
  rawId: "dungeon_tile:weald:p001",
  roomId: "room:weald:01",
  number: 1,
  name: "Fungal Spores",
  source: { file: WEALD_TILES_FRONT, page: 1, face: "front" },
  geometryVerified: true,
  geometryComplete: true,
  heroes: { aggressive: "G", defensive: "G", ranged: "G", support: "G" },
  monsters: { aggressive: "F", defensive: "C", ranged: "A", support: "B" },
  lootAreas: ["E"],
  areas: areas([
    { id: "A", capacity: 6 },
    { id: "B", capacity: 6 },
    { id: "C", capacity: 3 },
    { id: "D", capacity: 3 },
    { id: "E", capacity: 3 },
    { id: "F", capacity: 4 },
    { id: "G", capacity: 5 },
    { id: "H", capacity: 3 },
  ]),
  edges: edges(
    ["A-B", "A-C", "A-E", "B-E", "B-F", "C-E", "D-G", "E-F", "F-G", "F-H", "G-H"],
    ["C-D", "E-G"],
  ),
  necroticFungusAreas: [],
  zeroCapacityAreas: [],
  specialRegions: ["C", "E", "F", "G"].map((areaId) => ({
    areaId,
    iconId: ORANGE_STAR,
    effect: "toxicMushrooms" as const,
    status: "confirmed" as const,
    printedText: "Toxic Mushrooms: 怪物攻击该区域英雄未命中时，仅该区域所有英雄 1 腐蚀 2t",
    runtimeReady: true as const,
  })),
  wallNotes: [],
});
