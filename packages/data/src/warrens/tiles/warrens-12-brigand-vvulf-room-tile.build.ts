import { areas, edges, orangeStar, tile } from "./room-tile-geometry-helpers.build";

export const warrens12RoomTile = tile({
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
});
