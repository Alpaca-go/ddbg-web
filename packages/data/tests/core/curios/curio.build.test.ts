import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import normalized from "../../../normalized/corebox/curio.json";
import { loadGlyphMap } from "../../../src/shared/dictionary/glyph-map";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import { iconDictionarySchema } from "../../../src/shared/dictionary/schema";
import { curioFileSchema, isNegativeCurioEffect } from "../../../src/shared/curios/curio";
import { buildCurios } from "../../../src/core/curios/curio.build";

const glyphByRank = (rank: number) =>
  loadGlyphMap().glyphs.find((entry) => entry.rank === rank)!.glyph;

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const raw = rawFileSchema.parse(read("../../../extract/corebox/raw/curio.json"));
const dictionary = iconDictionarySchema.parse(
  read("../../../dictionary/icon-dictionary-v1.8.json"),
);
it("01–24 完整手打效果逐行一致；Torch 保留正面怪癖、Buff、饰品与补给", () => {
  const expected = [
    "stress negative debuff gold10",
    "stress negative blight buff",
    "stress negative disease provision",
    "stress blight debuff gold5",
    "stress negative buff trinket",
    "negative bleed positive",
    "bleed trinket positive gold5",
    "negative disease gold10 provision",
    "stress negative bleed gold5",
    "blight gold5 positive provision",
    "stress negative bleed positive",
    "stress negative bleed trinket",
    "stress negative blight gold5",
    "stress negative blight disease",
    "negative bleed gold10 provision",
    "blight positive gold5 provision",
    "stress negative bleed disease",
    "stress negative bleed trinket",
    "stress negative bleed gold10",
    "stress negative gold10 provision",
    "stress bleed disease gold10",
    "stress negative bleed trinket",
    "stress negative bleed disease",
    "stress bleed positive trinket",
  ];
  const cards = buildCurios(raw, dictionary).cards;
  expect(
    cards.map((c) =>
      c.rows
        .map((r) => {
          const e = r.effect!;
          return e.type === "status"
            ? e.kind
            : e.type === "gold"
              ? `gold${e.amount}`
              : e.type === "drawQuirk"
                ? e.polarity
                : e.type === "drawTrinket"
                  ? "trinket"
                  : e.type === "rollProvision"
                    ? "provision"
                    : e.type === "drawDisease"
                      ? "disease"
                      : "stress";
        })
        .join(" "),
    ),
  ).toEqual(expected);
  const p5 = cards[4]!.rows.map((r) => r.effect!);
  expect(p5.filter((e) => !isNegativeCurioEffect(e)).map((e) => e.type)).toEqual([
    "status",
    "drawTrinket",
  ]);
  expect(cards[0]!.rows[1]!.effect).toEqual({ type: "drawQuirk", polarity: "negative", count: 1 });
  expect(cards[16]!.rows[3]!.effect).toEqual({ type: "drawDisease", count: 1 });
  for (const card of cards)
    for (const row of card.rows) {
      const e = row.effect!;
      if (e.type === "status")
        expect(e).toEqual(
          e.kind === "buff" || e.kind === "debuff"
            ? { type: "status", kind: e.kind, duration: 2 }
            : { type: "status", kind: e.kind, amount: 1, duration: 3 },
        );
    }
});
it("24 张全部效果行已核实且可再生，来源 / 份数 / ID 守恒，不剔除卡牌", () => {
  const file = buildCurios(raw, dictionary);
  expect(file).toEqual(curioFileSchema.parse(normalized));
  expect(file.cards.filter((c) => c.rows.every((r) => r.effect))).toHaveLength(24);
  expect(curioFileSchema.parse(normalized).cards.every((c) => c.rows.every((r) => r.effect))).toBe(
    true,
  );
  expect(file.cards[20]!.rows.map((r) => r.effect!.type)).toEqual([
    "stress",
    "status",
    "drawDisease",
    "gold",
  ]);
  expect(file.cards.every((c, i) => c.source.page === i + 1 && c.copies === 1)).toBe(true);
  expect(curioFileSchema.safeParse({ ...file, cards: file.cards.slice(1) }).success).toBe(false);
  expect(
    curioFileSchema.safeParse({ ...file, cards: [...file.cards.slice(1), file.cards[1]] }).success,
  ).toBe(false);
});
it("核准行接受同位置的新图样，描述区域出现的同义图样不参与效果", () => {
  const changed = structuredClone(raw);
  const face = changed.cards[0]!.faces.front;
  const oldId = glyphByRank(978);
  // 未登记图样的占位指纹；只用于本测试替换同位置图样。
  const alias = "1".repeat(10);
  face.icons = face.icons.map((icon) =>
    icon.iconId === oldId ? { ...icon, iconId: alias } : icon,
  );
  face.icons.push({ iconId: oldId, bbox: [15, 10, 24, 20] });
  const row = buildCurios(changed, dictionary).cards[0]!.rows[1]!;
  expect(row).toMatchObject({
    iconId: alias,
    effect: { type: "drawQuirk", polarity: "negative", count: 1 },
    reason: null,
  });
});

it("图样已有冲突语义时，只有对应效果行待复核", () => {
  const changed = structuredClone(raw);
  const face = changed.cards[0]!.faces.front;
  const oldId = glyphByRank(978);
  const conflicting = glyphByRank(671);
  face.icons = face.icons.map((icon) =>
    icon.iconId === oldId ? { ...icon, iconId: conflicting } : icon,
  );
  const rows = buildCurios(changed, dictionary).cards[0]!.rows;
  expect(rows.map((row) => row.effect?.type ?? null)).toEqual(["stress", null, "status", "gold"]);
  expect(rows[1]!.reason).toContain("图样语义与第 2 行不符");
});

it("换来源、删效果图标或改动对应行的印刷数值会拒绝构建", () => {
  const missing = structuredClone(raw);
  missing.cards[20]!.faces.front.icons = missing.cards[20]!.faces.front.icons.filter(
    (i) => i.iconId !== glyphByRank(211),
  );
  expect(() => buildCurios(missing, dictionary)).toThrow("效果图标");
  const wrongSource = structuredClone(raw);
  wrongSource.cards[0]!.faces.front.file = "wrong.pdf";
  expect(() => buildCurios(wrongSource, dictionary)).toThrow("来源");
  const changed = structuredClone(raw);
  changed.cards[20]!.faces.front.spans = changed.cards[20]!.faces.front.spans.map((s) =>
    s.t.trim() === "10" ? { ...s, t: "20" } : s,
  );
  expect(() => buildCurios(changed, dictionary)).toThrow("印刷数字");

  const moved = structuredClone(raw);
  const spans = moved.cards[20]!.faces.front.spans;
  const gold = spans.find((span) => span.t.trim() === "10")!;
  const damage = spans.find((span) => span.t.trim() === "1")!;
  gold.bbox = [gold.bbox[0], damage.bbox[1], gold.bbox[2], damage.bbox[3]];
  expect(() => buildCurios(moved, dictionary)).toThrow("印刷数字");
});
