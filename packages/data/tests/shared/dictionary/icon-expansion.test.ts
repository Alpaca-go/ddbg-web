import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, it, vi } from "vitest";
import { defineHeroModule } from "../../../src/core/heroes/annotations/patch-helpers";
import { matchesCoreTrinketPrint } from "../../../src/core/trinkets/trinket-bindings";
import { loadGlyphMap } from "../../../src/shared/dictionary/glyph-map";
import { createGlyphLookup } from "../../../src/shared/icons";
import { DATA_ROOT } from "../../../src/shared/write-files";
import * as write from "../../../src/write";

const fixture = vi.hoisted(() => ({
  rangeId: "1".repeat(10),
  bleedId: "2".repeat(10),
}));

vi.mock("../../../dictionary/glyph-map.json", async (importOriginal) => {
  const { default: original } = await importOriginal<{
    default: {
      schema: string;
      glyphCount: number;
      glyphs: Array<{
        glyph: string;
        rank: number;
        target: string | null;
        artCategory?: string;
        status: string;
        source?: string;
      }>;
    };
  }>();
  const baseRank = original.glyphs.length;
  const extra = [
    { glyph: fixture.rangeId, rank: baseRank + 1, target: "range", status: "confirmed" },
    { glyph: fixture.bleedId, rank: baseRank + 2, target: "bleed", status: "confirmed" },
  ];
  return {
    default: {
      ...original,
      glyphCount: original.glyphs.length + extra.length,
      glyphs: [...original.glyphs, ...extra],
    },
  };
});

it("在表 B 追加射程和流血的印刷变体，发布目录逐字节一致", () => {
  const output = mkdtempSync(path.join(tmpdir(), "ddbg-icon-expansion-"));
  try {
    const coreDir = path.join(output, "corebox");
    const wealdDir = path.join(output, "extension/weald");
    write.writeNormalizedCorebox(coreDir);
    write.writeNormalizedWealdCurios(wealdDir);
    write.writeNormalizedWealdHigherQuests(wealdDir);
    write.writeNormalizedWealdLevelOneMonsters(wealdDir);
    write.writeNormalizedWealdLevelOneQuestCards(wealdDir);
    write.writeNormalizedWealdRooms(wealdDir);
    write.writeNormalizedWealdStygianRooms(wealdDir);

    for (const group of ["corebox", "extension/weald"]) {
      for (const name of readdirSync(path.join(output, group))) {
        expect(readFileSync(path.join(output, group, name), "utf8"), name).toBe(
          readFileSync(path.join(DATA_ROOT, "normalized", group, name), "utf8"),
        );
      }
    }
  } finally {
    rmSync(output, { recursive: true, force: true });
  }
});

it("英雄与饰品语义核对均接受表 B 同义新变体，拒绝异义变体", () => {
  const glyphMap = loadGlyphMap();
  const lookup = createGlyphLookup();
  expect(lookup.resolve(fixture.bleedId)).toMatchObject({ key: "bleed", naming: "confirmed" });
  expect(glyphMap.glyphs.at(-1)!.glyph).toBe(fixture.bleedId);
  expect(glyphMap.glyphs.find((icon) => icon.rank === 213)!.glyph).not.toBe(fixture.bleedId);

  const core = write.loadNormalizedCorebox();
  const charm = core.trinket.cards.find((card) => card.id === "trinket:p003")!;
  expect(matchesCoreTrinketPrint(charm, "trinket:p003")).toBe(true);
  const sameMeaningCharm = {
    ...charm,
    upright_half: {
      ...charm.upright_half,
      effect_lines: charm.upright_half.effect_lines.map((line) =>
        line.map((segment) =>
          segment.type === "icon" && segment.icon.key === "bleed"
            ? { ...segment, icon: lookup.resolve(fixture.bleedId) }
            : segment,
        ),
      ),
    },
  };
  expect(matchesCoreTrinketPrint(sameMeaningCharm, "trinket:p003")).toBe(true);

  const wrongMeaningCharm = {
    ...charm,
    upright_half: {
      ...charm.upright_half,
      effect_lines: charm.upright_half.effect_lines.map((line) =>
        line.map((segment) =>
          segment.type === "icon" && segment.icon.key === "bleed"
            ? { ...segment, icon: lookup.resolve(fixture.rangeId) }
            : segment,
        ),
      ),
    },
  };
  expect(matchesCoreTrinketPrint(wrongMeaningCharm, "trinket:p003")).toBe(false);

  const bellow = core.hero_skill.cards.find(
    (card) => card.name === "Bellow" && card.level === 1 && card.hero === "MAN-AT-ARMS",
  )!;
  const segment = { type: "icon", icon: lookup.resolve(fixture.rangeId) } as const;
  const card = { ...bellow, stats_line: [segment], effect_lines: [] };
  const apply = defineHeroModule({
    id: "h12",
    hero: "MAN-AT-ARMS",
    entries: {},
    fixes: [
      {
        id: card.id,
        name: card.name,
        page: card.pages[0]!,
        level: 1,
        expectedEffects: [],
        expectedStats: "{range}",
        stats: [
          {
            line: "stats",
            segment: 0,
            expectKey: "range",
          },
        ],
      },
    ],
  }).apply;
  expect(apply([card])[0]?.stats_line).toEqual([segment]);
});
