import { printIcon } from "../../shared/print-icons";
import { placements, edges } from "./ruins-room-tile-geometry.build";
import { ruinsRoomTileShape } from "./ruins-room-tile";

const fountainHeroes = { aggressive: "I", defensive: "J", ranged: "J", support: "I" };
const fountainMonsters = { aggressive: "D", defensive: "E", ranged: "C", support: "A" };

/** R-065/VQ-06：仅本面获批位置；不全局解释同形星号。 */
export const ruins03RoomTile = ruinsRoomTileShape.parse({
  id: "room_tile:ruins:03",
  rawId: "dungeon_tile:p002",
  roomId: "room:ruins:03",
  location: "ruins",
  number: 3,
  name: "Healing Fountain",
  source: { file: "DD_COREBOX_TILES_FRONT.pdf", page: 2, face: "front" },
  geometryVerified: true,
  usable: true,
  deployment: {
    printReview: "verified",
    heroes: fountainHeroes,
    monsters: fountainMonsters,
    lootAreas: [],
    markers: placements(fountainHeroes, fountainMonsters, []),
  },
  specialRegions: [
    {
      areaId: "G",
      iconId: printIcon("area_marker", 435),
      effect: "healingWaters",
      status: "confirmed",
      printedText: "Healing Waters: Heroes ending their turn here heal 3.",
      runtimeReady: true,
    },
  ],
  areas: [2, 4, 2, 3, 3, 3, 3, 3, 2, 2].map((capacity, i) => ({
    id: "ABCDEFGHIJ"[i],
    capacity,
    elevation: i === 0 || i === 2 ? "high" : "normal",
  })),
  edges: [
    ...edges(["A-B", "B-C", "B-D", "B-E", "D-F", "E-H", "F-G", "G-H", "F-I", "H-J"]),
    ...edges(["D-G", "E-G", "G-I", "G-J"], true),
    ...edges(["A-D", "C-E", "I-J"], false, true),
  ],
  unresolvedMarkers: [],
});
