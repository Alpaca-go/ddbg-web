import { ritualChamberSchema } from "./ruins-01-ritual-chamber-room-tile";
import { printIcon, printSourceIcon } from "../../shared/print-icons";

/** Kyries 2026-10-10 批准核对表，E-F 黑墙不相邻（R-054）；只有这一面。 */
export const approvedRoomTileGeometry = ritualChamberSchema.parse({
  id: "room_tile:ruins:01",
  roomId: "room:ruins:01",
  location: "ruins",
  number: 1,
  rawId: "dungeon_tile:p001",
  name: "Ritual Chamber",
  source: { file: "DD_COREBOX_TILES_FRONT.pdf", page: 1, face: "front" },
  geometryVerified: true,
  usable: true,
  deployment: {
    printReview: "verified",
    heroes: { aggressive: "H", ranged: "H", defensive: "C", support: "C" },
    monsters: { aggressive: "J", defensive: "D", support: "D", ranged: "F" },
    lootAreas: ["C", "H"],
    markers: [
      {
        areaId: "C",
        iconId: printSourceIcon("corebox/raw/dungeon_tile.json:dungeon_tile:p001:front:25"),
        semantic: "hero_support_start",
        status: "confirmed",
      },
      {
        areaId: "D",
        iconId: printIcon("stance_support_monster_slot", 216),
        semantic: "monster_support_start",
        status: "confirmed",
      },
      {
        areaId: "C",
        iconId: printSourceIcon("corebox/raw/dungeon_tile.json:dungeon_tile:p001:front:3"),
        semantic: "cornered",
        status: "confirmed",
      },
      {
        areaId: "H",
        iconId: printSourceIcon("corebox/raw/dungeon_tile.json:dungeon_tile:p001:front:3"),
        semantic: "cornered",
        status: "confirmed",
      },
    ],
  },
  areas: [
    { id: "A", capacity: 4, elevation: "normal" },
    { id: "B", capacity: 3, elevation: "normal" },
    { id: "C", capacity: 3, elevation: "normal" },
    { id: "D", capacity: 3, elevation: "normal" },
    { id: "E", capacity: 3, elevation: "normal" },
    { id: "F", capacity: 2, elevation: "high" },
    { id: "G", capacity: 3, elevation: "normal" },
    { id: "H", capacity: 2, elevation: "normal" },
    { id: "I", capacity: 3, elevation: "normal" },
    { id: "J", capacity: 2, elevation: "normal" },
  ],
  edges: [
    ...[
      ["A", "B"],
      ["A", "D"],
      ["A", "E"],
      ["B", "C"],
      ["C", "E"],
      ["C", "G"],
      ["D", "E"],
      ["D", "H"],
      ["G", "J"],
      ["H", "I"],
      ["I", "J"],
    ].map(([from, to]) => ({ from, to, cornerOnly: false, blocked: false })),
    { from: "E", to: "F", cornerOnly: false, blocked: true },
    ...[
      ["D", "I"],
      ["E", "G"],
      ["G", "I"],
    ].map(([from, to]) => ({ from, to, cornerOnly: true, blocked: false })),
  ],
  unresolvedMarkers: [],
});
