import { printCardArtUrl } from "./print-art-url";
import printMap from "./hero-standee-print-art-map.json";

export type HeroStandeeArtEntry = {
  readonly hero: string;
  readonly face: string;
  readonly pngRel: string;
  readonly primaryPdf: string;
  readonly printPage: number;
  readonly diecutPt: readonly number[];
  readonly diecutWhPt: readonly number[];
  readonly cropMethod: string;
  readonly matchMethod: string;
  readonly reviewVerdict: string;
};

const standeeByHero = new Map<string, HeroStandeeArtEntry>(
  (printMap.standees as HeroStandeeArtEntry[]).map((e) => [e.hero, e]),
);

export function lookupHeroStandeeArt(heroName: string): HeroStandeeArtEntry | undefined {
  return standeeByHero.get(heroName);
}

export function listHeroStandeeArt(): readonly HeroStandeeArtEntry[] {
  return printMap.standees as HeroStandeeArtEntry[];
}

export function cachedPrintHeroStandeeUrl(entry: Pick<HeroStandeeArtEntry, "pngRel">): string {
  return printCardArtUrl(entry.pngRel);
}

export function heroStandeeArtMapMeta(): {
  readonly schema: string;
  readonly standeeCount: number;
  readonly pendingConfirmation: readonly string[];
} {
  return {
    schema: printMap.schema,
    standeeCount: printMap.standees.length,
    pendingConfirmation: printMap.pendingConfirmation,
  };
}
