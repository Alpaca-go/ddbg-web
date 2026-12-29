import {
  approvedTorturePlacements,
  tortureChamberSchema,
} from "./ruins-02-torture-chamber-room-tile";
export { tortureChamberSchema };

export const approvedTortureChamber = tortureChamberSchema.parse({
  id: "room_tile:ruins:02",
  rawId: "dungeon_tile:p002",
  roomId: "room:ruins:02",
  location: "ruins",
  number: 2,
  name: "Torture Chamber",
  source: { file: "DD_COREBOX_TILES_BACK.pdf", page: 2, face: "back" },
  geometryVerified: true,
  usable: true,
  deployment: {
    printReview: "verified",
    heroes: { aggressive: "H", defensive: "H", ranged: "H", support: "H" },
    monsters: { aggressive: "D", defensive: "D", ranged: "E", support: "C" },
    lootAreas: ["A", "B", "E"],
    markers: approvedTorturePlacements.map((m) => ({ ...m, status: "confirmed" })),
  },
  specialRegions: [
    {
      areaId: "H",
      effect: "unholyAura",
      status: "confirmed",
      printedText: "Unholy Aura: Heroes in this Area can't heal or be healed.",
      runtimeReady: true,
    },
  ],
  areas: [2, 2, 3, 4, 2, 3, 3, 4].map((capacity, i) => ({
    id: "ABCDEFGH"[i],
    capacity,
    elevation: "normal",
  })),
  edges: [
    ...["AC", "BC", "BF", "CD", "CF", "DE", "DG", "DH", "EG", "GH"].map((pair) => ({
      from: pair[0],
      to: pair[1],
      cornerOnly: false,
      blocked: false,
    })),
    ...["AB", "AE"].map((pair) => ({
      from: pair[0],
      to: pair[1],
      cornerOnly: true,
      blocked: false,
    })),
    { from: "F", to: "H", cornerOnly: true, blocked: true },
    ...["CH", "FD"].map((pair) => ({
      from: pair[0],
      to: pair[1],
      cornerOnly: false,
      blocked: true,
    })),
  ],
  unresolvedMarkers: [],
});
