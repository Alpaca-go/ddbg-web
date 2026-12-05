import { printCardArtUrl } from "./print-art-url";
import printMap from "./hamlet-board-print-art-map.json";

export type HamletBoardArtEntry = {
  readonly id: string;
  readonly face: string;
  readonly pngRel: string;
  readonly primaryPdf: string;
  readonly printPage: number;
  readonly cropMethod: string;
  readonly textSnippet: string;
  readonly matchMethod: string;
  readonly reviewVerdict: string;
};

export function lookupHamletBoardArt(): HamletBoardArtEntry {
  return printMap.board as HamletBoardArtEntry;
}

export function cachedPrintHamletBoardUrl(entry: Pick<HamletBoardArtEntry, "pngRel">): string {
  return printCardArtUrl(entry.pngRel);
}

export function hamletBoardArtMapMeta() {
  return {
    schema: printMap.schema,
    trimBoxPt: printMap.source.trimBoxPt,
    pendingConfirmation: printMap.pendingConfirmation,
  };
}
