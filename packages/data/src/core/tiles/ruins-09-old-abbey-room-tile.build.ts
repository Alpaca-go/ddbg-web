import { printSourceIcon } from "../../shared/print-icons";
import { edges, numberedAreas, approvedTile } from "./ruins-room-tile-geometry.build";

export const ruins09RoomTile = approvedTile({
  number: 9,
  name: "Old Abbey",
  runtimeReady: true,
  page: 5,
  face: "front",
  heroes: { aggressive: "O8", defensive: "O8", ranged: "O8", support: "O8" },
  monsters: { aggressive: "O5", defensive: "O5", ranged: "O2", support: "O3" },
  lootAreas: ["O2", "O3"],
  areas: numberedAreas("O", [4, 3, 2, 3, 4, 3, 2, 4, 2]),
  edges: [
    ...edges([
      "O1-O2",
      "O1-O3",
      "O1-O5",
      "O2-O4",
      "O3-O6",
      "O4-O7",
      "O6-O9",
      "O5-O8",
      "O7-O8",
      "O8-O9",
    ]),
    ...edges(["O2-O5", "O3-O5", "O5-O7", "O5-O9"], true),
    ...edges(["O4-O5", "O5-O6"], false, true),
  ],
  specialRegions: ["O1", "O5"].map((areaId) => ({
    areaId,
    iconId: printSourceIcon("corebox/raw/dungeon_tile.json:dungeon_tile:p001:front:3"),
    effect: "feelingThePresence" as const,
    printedText:
      "Feeling the Presence: Heroes ending their turn here suffer Stress +1 per Negative Quirk and heal 1 / Hero Level per Positive Quirk.",
  })),
});
