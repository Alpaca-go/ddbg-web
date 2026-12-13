import { describe, expect, it } from "vitest";
import standeeMap from "./hero-standee-print-art-map.json";
import {
  cachedPrintHeroStandeeUrl,
  heroStandeeArtMapMeta,
  listHeroStandeeArt,
  lookupHeroStandeeArt,
} from "./resolve-print-hero-standee-art";

describe("print hero standee art map", () => {
  it("maps 14 formal heroes (Core 8 + Weald/Cove/Warrens 6) to punchboard pngRel slugs", () => {
    const meta = heroStandeeArtMapMeta();
    expect(meta.schema).toBe("ddbg.print-hero-standee-art-map.v1");
    expect(meta.standeeCount).toBe(14);
    expect(listHeroStandeeArt().length).toBe(14);
    for (const row of standeeMap.standees) {
      expect(row.diecutWhPt[0]).toBeGreaterThan(175);
      expect(row.diecutWhPt[1]).toBeGreaterThan(235);
      expect(lookupHeroStandeeArt(row.hero)?.pngRel).toBe(row.pngRel);
      expect(cachedPrintHeroStandeeUrl(row)).toBe(`/print-card-art/${row.pngRel}`);
    }
    for (const hero of [
      "HOUNDMASTER",
      "SHIELDBREAKER",
      "MAN-AT-ARMS",
      "FLAGELLANT",
      "LEPER",
      "ANTIQUARIAN",
    ]) {
      expect(lookupHeroStandeeArt(hero)?.reviewVerdict).toBe("verified_2026-12-13");
    }
  });

  it("does not reference TTS hero-token cache paths", () => {
    const json = JSON.stringify(standeeMap);
    expect(json).not.toContain("hero-token-");
    expect(json).not.toContain("tts-card-art");
    expect(json).not.toContain("steamusercontent");
  });

  it("records pending items instead of inventing extension heroes", () => {
    expect(heroStandeeArtMapMeta().pendingConfirmation.length).toBeGreaterThan(0);
    expect(lookupHeroStandeeArt("JESTER")).toBeUndefined();
  });
});
