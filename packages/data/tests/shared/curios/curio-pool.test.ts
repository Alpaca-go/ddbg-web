import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadGlyphMap } from "../../../src/shared/dictionary/glyph-map";
import {
  coveCurioFileSchema,
  curioFileSchema,
  wealdCurioFileSchema,
} from "../../../src/shared/curios/curio";
import { curioPoolIdentity, locationCurioPool } from "../../../src/shared/curios/curio-pool";

const read = (path: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8")) as unknown;
const core = curioFileSchema.parse(read("normalized/corebox/curio.json")).cards;
const weald = wealdCurioFileSchema.parse(read("normalized/extension/weald/curio.json")).cards;
const cove = coveCurioFileSchema.parse(read("normalized/extension/cove/curio.json")).cards;

describe("地点奇物组池（核心 R9–Weald W3）", () => {
  it("核心 raw 旗帜身份对应 8 张通用和 16 张遗迹", () => {
    const raw = read("extract/corebox/raw/curio.json") as {
      cards: { id: string; faces: { front: { icons: { iconId: string }[] } } }[];
    };
    const glyphByRank = (rank: number) =>
      loadGlyphMap().glyphs.find((entry) => entry.rank === rank)!.glyph;
    for (const card of core) {
      const common = card.source.page <= 8;
      expect(curioPoolIdentity(card)).toBe(common ? "common" : "ruins");
      expect(JSON.stringify(raw.cards.find((entry) => entry.id === card.id))).toContain(
        common ? glyphByRank(237) : glyphByRank(141),
      );
    }
  });

  it("Weald 只混入通用卡，保留 24 张实体、同名异卡及稳定顺序", () => {
    const before = structuredClone({ core, weald });
    const pool = locationCurioPool(core, { location: "weald", cards: weald });
    expect(pool).toEqual([...core.slice(0, 8), ...weald]);
    expect(new Set(pool.map((card) => card.id)).size).toBe(24);
    expect(pool.reduce((sum, card) => sum + card.copies, 0)).toBe(24);
    expect(pool.filter((card) => curioPoolIdentity(card) === "ruins")).toEqual([]);
    expect(locationCurioPool(core, { location: "ruins" })).toEqual(core);
    expect({ core, weald }).toEqual(before);
    expect(
      locationCurioPool([...core].reverse(), { location: "weald", cards: [...weald].reverse() }),
    ).toEqual([...core.slice(0, 8).reverse(), ...[...weald].reverse()]);
  });

  it("拒绝缺卡、重复与跨包替换，不以总长度代替来源校验", () => {
    expect(() => locationCurioPool(core.slice(1), { location: "ruins" })).toThrow();
    expect(() => locationCurioPool([...core.slice(1), core[1]!], { location: "ruins" })).toThrow();
    expect(() =>
      locationCurioPool(core, { location: "weald", cards: [...weald.slice(1), core[0]!] }),
    ).toThrow();
    expect(() => locationCurioPool(core, { location: "weald", cards: weald.slice(1) })).toThrow();
  });
});

it("Weald 出征目录精确要求 8 通用＋16 当地，不能用任意 24 张凑数", async () => {
  const { curioPoolSchemaForLocation } = await import("../../../src/shared/curios/curio-pool");
  const pool = locationCurioPool(core, { location: "weald", cards: weald });
  const schema = curioPoolSchemaForLocation("weald");
  expect(schema.parse(pool)).toEqual(pool);
  expect(schema.parse([...pool].reverse())).toEqual([...pool].reverse());
  expect(schema.safeParse(core).success).toBe(false);
  expect(curioPoolSchemaForLocation("ruins").safeParse(pool).success).toBe(false);
  expect(schema.safeParse([...pool.slice(1), core[8]!]).success).toBe(false);
  expect(schema.safeParse([...pool.slice(1), pool[1]!]).success).toBe(false);
  expect(schema.safeParse([...pool.slice(0, 8), ...weald.slice(1), weald[1]!]).success).toBe(false);
});

it("Cove 出征目录精确要求 8 通用＋16 当地", async () => {
  const { curioPoolSchemaForLocation } = await import("../../../src/shared/curios/curio-pool");
  const pool = locationCurioPool(core, { location: "cove", cards: cove });
  const schema = curioPoolSchemaForLocation("cove");
  expect(schema.parse(pool)).toEqual(pool);
  expect(schema.safeParse(core).success).toBe(false);
  expect(schema.safeParse([...pool.slice(0, 8), ...weald]).success).toBe(false);
});
