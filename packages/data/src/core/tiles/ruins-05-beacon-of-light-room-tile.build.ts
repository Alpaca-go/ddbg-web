import { printIcon, printSourceIcon } from "../../shared/print-icons";
import { placements, edges } from "./ruins-room-tile-geometry.build";
import { ruinsRoomTileShape } from "./ruins-room-tile";

export const ruins05RoomTile = ruinsRoomTileShape.parse({
  id: "room_tile:ruins:05",
  rawId: "dungeon_tile:p003",
  roomId: "room:ruins:05",
  location: "ruins",
  number: 5,
  name: "Beacon of Light",
  source: { file: "DD_COREBOX_TILES_FRONT.pdf", page: 3, face: "front" },
  geometryVerified: true,
  usable: true,
  deployment: {
    printReview: "verified",
    heroes: { aggressive: "L6", defensive: "L7", ranged: "L6", support: "L7" },
    monsters: { aggressive: "L1", defensive: "L5", ranged: "L1", support: "L2" },
    lootAreas: ["L9"],
    markers: placements(
      { aggressive: "L6", defensive: "L7", ranged: "L6", support: "L7" },
      { aggressive: "L1", defensive: "L5", ranged: "L1", support: "L2" },
      ["L9"],
    ),
  },
  specialRegions: [
    ...["L1", "L3", "L6", "L7", "L9"].map((areaId) => ({
      areaId,
      iconId: printSourceIcon("corebox/raw/dungeon_tile.json:dungeon_tile:p001:front:3"),
      effect: "stressfulDarkness",
      status: "confirmed",
      printedText: "Stressful Darkness: Heroes ending their turn here suffer +1 Stress.",
      runtimeReady: true,
    })),
    {
      areaId: "L2",
      iconId: printIcon("area_marker", 435),
      effect: "beaconOfLight",
      status: "confirmed",
      printedText: "Beacon of Light: Heroes ending their turn here recover 1 Stress.",
      runtimeReady: true,
    },
  ],
  areas: [4, 4, 3, 2, 3, 2, 2, 2, 2].map((capacity, i) => ({
    id: `L${i + 1}`,
    capacity,
    elevation: "normal",
  })),
  edges: edges(["L1-L3", "L1-L4", "L2-L5", "L3-L6", "L4-L5", "L4-L7", "L5-L8", "L8-L9"]),
  unresolvedMarkers: [],
});
