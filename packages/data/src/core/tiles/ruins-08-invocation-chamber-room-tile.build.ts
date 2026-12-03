import { printSourceIcon } from "../../shared/print-icons";
import { edges, numberedAreas, approvedTile } from "./ruins-room-tile-geometry.build";

export const ruins08RoomTile = approvedTile({
  number: 8,
  name: "Invocation Chamber",
  runtimeReady: true,
  page: 5,
  face: "back",
  heroes: { aggressive: "I9", defensive: "I9", ranged: "I10", support: "I10" },
  monsters: { aggressive: "I5", defensive: "I3", ranged: "I1", support: "I2" },
  lootAreas: ["I2", "I7"],
  areas: numberedAreas("I", [4, 2, 3, 4, 2, 3, 2, 3, 4, 3]),
  edges: [
    ...edges(["I1-I3", "I2-I5", "I3-I4", "I4-I5", "I3-I6", "I4-I7", "I5-I8", "I6-I9", "I8-I10"]),
    ...edges(["I1-I4", "I2-I4", "I3-I7", "I4-I8"], true),
  ],
  specialRegions: [
    {
      areaId: "I4",
      iconId: printSourceIcon("corebox/raw/dungeon_tile.json:dungeon_tile:p001:front:3"),
      effect: "theInvokers",
      printedText:
        "The Invokers: The last Monster each round always moves towards this Area instead of step 2 of the Monster's turn.",
    },
    {
      areaId: "I4",
      iconId: printSourceIcon("corebox/raw/dungeon_tile.json:dungeon_tile:p001:front:3"),
      effect: "invokingAbyss",
      printedText:
        "Invoking Abyss: At the end of a round, if there are Monsters in this Area, all four Heroes suffer Stress +2.",
    },
  ],
});
