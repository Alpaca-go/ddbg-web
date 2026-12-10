import { areas, edges, orangeStar, tile } from "./room-tile-geometry-helpers.build";
import { POISONOUS_WATERS } from "../rooms/swine-prince-room";

export const warrens10RoomTile = tile({
  id: POISONOUS_WATERS.tileId,
  roomId: POISONOUS_WATERS.roomId,
  number: 10,
  name: "Swine Prince Room",
  geometryVerified: true,
  geometryComplete: true,
  heroes: { aggressive: "G", defensive: "D", ranged: "G", support: "D" },
  monsters: { aggressive: "B", defensive: "B", ranged: "B", support: "B" },
  lootAreas: [],
  areas: areas([
    { id: "A", capacity: 3 },
    { id: "B", capacity: 5 },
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
  specialRegions: POISONOUS_WATERS.areaIds.map((areaId) => ({
    ...orangeStar(areaId),
    printedText: "Poisonous Waters 橙星",
  })),
  wallNotes: ["Boss 面；原 I 并入 G；左下 L 形粗黑"],
});
