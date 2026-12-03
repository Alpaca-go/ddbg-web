import { printSourceIcon } from "../../shared/print-icons";
import { edges, numberedAreas, approvedTile } from "./ruins-room-tile-geometry.build";

export const ruins04RoomTile = approvedTile({
  number: 4,
  name: "Spiked Pit",
  runtimeReady: true,
  page: 3,
  face: "back",
  heroes: { aggressive: "S11", defensive: "S11", ranged: "S12", support: "S10" },
  monsters: { aggressive: "S5", defensive: "S3", ranged: "S1", support: "S5" },
  lootAreas: ["S1", "S3"],
  areas: numberedAreas("S", [2, 4, 3, 3, 3, 2, 2, 4, 2, 3, 3, 3], ["S1"]),
  edges: [
    ...edges([
      "S2-S4",
      "S3-S6",
      "S4-S5",
      "S4-S8",
      "S5-S8",
      "S5-S9",
      "S6-S7",
      "S7-S9",
      "S8-S9",
      "S8-S10",
      "S8-S11",
      "S9-S11",
      "S9-S12",
      "S10-S11",
      "S11-S12",
    ]),
    ...edges(["S1-S2", "S5-S7"], false, true),
  ],
  specialRegions: [
    {
      areaId: "S5",
      iconId: printSourceIcon("corebox/raw/dungeon_tile.json:dungeon_tile:p001:front:3"),
      effect: "circleOfPower",
      printedText: "Circle of Power: Monsters ending their turn here heal 4.",
    },
    ...["S8", "S9"].map((areaId) => ({
      areaId,
      iconId: printSourceIcon("corebox/raw/dungeon_tile.json:dungeon_tile:p001:front:3"),
      effect: "spikedPit" as const,
      printedText:
        "Spiked Pit: Heroes and Monsters that are Shuffled or standing here at the end of their turn take Damage 3 and suffer Bleed 1 / 3t.",
    })),
  ],
});
