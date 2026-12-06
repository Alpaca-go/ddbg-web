import { edges, areas, tile, ORANGE_STAR } from "./room-tile-geometry-helpers.build";
import { WEALD_TILES_BACK } from "./room-tile-geometry";

export const weald04RoomTile = tile({
  id: "room_tile:weald:04",
  rawId: "dungeon_tile:weald:p002",
  roomId: "room:weald:04",
  number: 4,
  name: "Stash",
  source: { file: WEALD_TILES_BACK, page: 2, face: "back" },
  geometryVerified: true,
  geometryComplete: true,
  heroes: { aggressive: "G", defensive: "F", ranged: "A", support: "I" },
  monsters: { aggressive: "C", defensive: "H", ranged: "B", support: "D" },
  lootAreas: ["D"],
  areas: areas([
    { id: "A", capacity: 4 },
    { id: "B", capacity: 4 },
    { id: "C", capacity: 3 },
    { id: "D", capacity: 3 },
    { id: "E", capacity: 2, elevation: "low" },
    { id: "F", capacity: 6 },
    { id: "G", capacity: 4 },
    { id: "H", capacity: 3 },
    { id: "I", capacity: 3 },
  ]),
  edges: edges(
    ["A-B", "B-C", "B-F", "C-F", "D-E", "E-F", "F-H", "F-I", "G-H", "H-I"],
    ["B-E", "E-H"],
  ),
  necroticFungusAreas: [],
  zeroCapacityAreas: [],
  specialRegions: [
    {
      areaId: "D",
      iconId: ORANGE_STAR,
      effect: "precious",
      status: "confirmed",
      printedText: "Precious: 怪物在 D 结束回合时其他怪物增益 2t ×2",
      runtimeReady: true,
    },
  ],
  wallNotes: ["A 下方横向黑块", "D／E 下方与 G 上方横向黑块"],
});
