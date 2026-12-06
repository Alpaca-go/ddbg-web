import { edges, areas, tile, ORANGE_STAR } from "./room-tile-geometry-helpers.build";
import { WEALD_TILES_FRONT } from "./room-tile-geometry";

export const weald05RoomTile = tile({
  id: "room_tile:weald:05",
  rawId: "dungeon_tile:weald:p003",
  roomId: "room:weald:05",
  number: 5,
  name: "Infected Oak",
  source: { file: WEALD_TILES_FRONT, page: 3, face: "front" },
  geometryVerified: true,
  geometryComplete: true,
  heroes: { aggressive: "F", defensive: "C", ranged: "H", support: "G" },
  monsters: { aggressive: "E", defensive: "A", ranged: "G", support: "B" },
  lootAreas: ["B", "D"],
  areas: areas([
    { id: "A", capacity: 3 },
    { id: "B", capacity: 4 },
    { id: "C", capacity: 3 },
    { id: "D", capacity: 4 },
    { id: "E", capacity: 2 },
    { id: "F", capacity: 3 },
    { id: "G", capacity: 2 },
    { id: "H", capacity: 4 },
    { id: "I", capacity: 0, elevation: "normal" },
  ]),
  edges: edges(
    ["A-B", "A-D", "B-C", "B-I", "C-E", "D-F", "D-I", "E-H", "E-I", "F-G", "G-H", "G-I"],
    ["A-I", "B-D", "B-E", "C-I", "D-G", "E-G", "F-I", "H-I"],
  ),
  necroticFungusAreas: [],
  zeroCapacityAreas: ["I"],
  specialRegions: ["B", "D", "E", "G"].map((areaId) => ({
    areaId,
    iconId: ORANGE_STAR,
    effect: "poisonousRoots" as const,
    status: "confirmed" as const,
    printedText: "Poisonous Roots: 英雄在该区域结束回合受到 2 腐蚀 2t",
    runtimeReady: true as const,
  })),
  wallNotes: ["G 下方黑色矩形缺口"],
});
