import { printSourceIcon } from "../../shared/print-icons";
import { edges, numberedAreas, approvedTile } from "./ruins-room-tile-geometry.build";

export const ruins06RoomTile = approvedTile({
  number: 6,
  name: "Treasure Chamber",
  runtimeReady: true,
  page: 4,
  face: "back",
  heroes: { aggressive: "T8", defensive: "T3", ranged: "T8", support: "T3" },
  monsters: { aggressive: "T2", defensive: "T5", ranged: "T9", support: "T1" },
  lootAreas: ["T4"],
  areas: numberedAreas("T", [2, 4, 3, 2, 4, 2, 2, 3, 3]),
  edges: [
    ...edges(["T1-T2", "T1-T5", "T2-T3", "T2-T5", "T5-T6", "T5-T7", "T7-T9", "T8-T9"]),
    ...edges(["T4-T5"], false, true),
  ],
  specialRegions: [
    {
      areaId: "T5",
      iconId: printSourceIcon("corebox/raw/dungeon_tile.json:dungeon_tile:p004:front:18"),
      effect: "lootTheChest",
      printedText: "Loot the Chest: Spend 2 actions here to draw a Trinket. Once per battle.",
    },
    {
      areaId: "T6",
      iconId: printSourceIcon("corebox/raw/dungeon_tile.json:dungeon_tile:p004:front:18"),
      effect: "hideAndHeal",
      printedText:
        "Hide and Heal: If there are no Monsters in this Area, spend 1 action here and suffer Stress +2 to remove all Wounds.",
    },
  ],
});
