import type { PrintMonsterArtEntry } from "./resolve-print-monster-art";
import printMap from "./warrens-monster-print-art-map.json";
import { printCardArtUrl } from "./print-art-url";

export type PrintWarrensMonsterArtEntry = PrintMonsterArtEntry & {
  readonly engineId?: string;
  readonly face: "front" | "back";
};

const byEngineFace = new Map<string, PrintWarrensMonsterArtEntry>();
for (const row of printMap.cards as PrintWarrensMonsterArtEntry[]) {
  const engineId = row.engineId ?? row.id.replace(/:back$/, "");
  byEngineFace.set(`${engineId}:${row.face}`, row);
}

export function lookupPrintWarrensMonsterFace(
  monsterCardId: string,
  face: "front" | "back" = "front",
): PrintWarrensMonsterArtEntry | undefined {
  return byEngineFace.get(`${monsterCardId}:${face}`);
}

export function cachedPrintWarrensMonsterUrl(
  entry: Pick<PrintWarrensMonsterArtEntry, "pngRel">,
): string {
  return printCardArtUrl(entry.pngRel);
}
