import { printSourceIcon } from "../../shared/print-icons";
import { edges, numberedAreas, approvedTile } from "./ruins-room-tile-geometry.build";

export const ruins07RoomTile = approvedTile({
  number: 7,
  name: "Tomb of Ancestor",
  runtimeReady: true,
  page: 4,
  face: "front",
  heroes: { aggressive: "A7", defensive: "A3", ranged: "A3", support: "A3" },
  monsters: { aggressive: "A9", defensive: "A4", ranged: "A1", support: "A4" },
  lootAreas: ["A1", "A9"],
  areas: numberedAreas("A", [2, 2, 4, 3, 4, 2, 3, 2, 3]),
  edges: [
    ...edges(["A1-A2", "A2-A3", "A2-A4", "A4-A5", "A4-A6", "A5-A6", "A6-A8", "A7-A8", "A8-A9"]),
    ...edges(["A1-A4", "A3-A4", "A6-A7", "A6-A9"], true),
  ],
  specialRegions: [
    {
      areaId: "A4",
      iconId: printSourceIcon("corebox/raw/dungeon_tile.json:dungeon_tile:p004:front:18"),
      effect: "ancestorGlory",
      printedText:
        "Ancestor's Glory: Heroes standing here are immune to Blight, Bleed, Debuff, Stun, Mark and Shuffle. Remove any of these Conditions if already applied.",
    },
  ],
});
