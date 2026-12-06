import { printSourceIcon } from "../../shared/print-icons";
import { edges, areas, tile } from "./room-tile-geometry-helpers.build";
import { WEALD_TILES_FRONT } from "./room-tile-geometry";

const GREEN_STAR = printSourceIcon(
  "extension/weald/raw/monster_medium.json:monster_medium:weald:p012:front:26",
);

export const weald09RoomTile = tile({
  id: "room_tile:weald:09",
  rawId: "dungeon_tile:weald:p005",
  roomId: "room:weald:09",
  number: 9,
  name: "The Clearing",
  source: { file: WEALD_TILES_FRONT, page: 5, face: "front" },
  geometryVerified: true,
  geometryComplete: true,
  heroes: { aggressive: "A", defensive: "A", ranged: "C", support: "C" },
  monsters: { aggressive: "E", defensive: "D", ranged: "G", support: "B" },
  lootAreas: ["B"],
  areas: areas([
    { id: "A", capacity: 2 },
    { id: "B", capacity: 6 },
    { id: "C", capacity: 2 },
    { id: "D", capacity: 4 },
    { id: "E", capacity: 4 },
    { id: "F", capacity: 3, elevation: "low" },
    { id: "G", capacity: 3, elevation: "high" },
  ]),
  edges: edges(["A-D", "B-F", "C-E", "D-F", "E-F", "F-G"], ["B-D", "B-E", "D-G", "E-G"]),
  necroticFungusAreas: [],
  zeroCapacityAreas: [],
  specialRegions: [
    {
      areaId: "B",
      iconId: GREEN_STAR,
      effect: "clearingHere",
      status: "confirmed",
      printedText: "Clearing: 英雄在 B 结束回合恢复 1 压力；怪物在 B 结束回合随机移除一个宝箱",
      runtimeReady: false,
    },
    {
      areaId: "B",
      iconId: GREEN_STAR,
      effect: "clearingOurs",
      status: "confirmed",
      printedText: "Ours!: 英雄拾取宝箱时所有怪物减益 1t、增益 2t（不限于 B）",
      runtimeReady: false,
    },
  ],
  wallNotes: ["A–B、B–C 竖缝", "B 左右下角横向凹口"],
});
