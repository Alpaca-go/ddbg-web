import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import { coveCurioFileSchema, planCurioEffects } from "../../../src/shared/curios/curio";
import { buildCoveCurios } from "../../../src/cove/curios/curio.build";
import { loadNormalizedCoveCurios, writeNormalizedCoveCurios } from "../../../src/cove/write";
import { printSourceIcon } from "../../../src/shared/print-icons";
import { formatCurioPrintedRow } from "../../../src/shared/curios/printed-row";

const read = (file: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../../${file}`, import.meta.url), "utf8")) as unknown;
const input = () => ({
  raw: rawFileSchema.parse(read("extract/extension/cove/raw/curio.json")),
});
if (process.env.WRITE_NORMALIZED === "1") writeNormalizedCoveCurios();
const built = loadNormalizedCoveCurios();

describe("Cove 16 张 Curio 转录与审阅边界（C1、R14、R-048、Q-186）", () => {
  it("完整保留 16 张、64 行与同名异卡，重建与提交文件一致", () => {
    expect(coveCurioFileSchema.parse(read("normalized/extension/cove/curio.json"))).toEqual(built);
    expect(built.cards.map((card) => card.source.page)).toEqual(
      Array.from({ length: 16 }, (_, i) => i + 1),
    );
    expect(built.cards.every((card) => card.rows.length === 4)).toBe(true);
    expect(built.cards.filter((card) => card.name === "Bas Relief")).toHaveLength(2);
    expect(built.cards[0]?.rows).not.toEqual(built.cards[1]?.rows);
  });

  it("p011 Fish Carcass 第 2 行裸抽负面怪癖、第 3 行 1 blight 3t", () => {
    const card = built.cards.find((entry) => entry.id === "curio:cove:p011")!;
    const negative = printSourceIcon("extension/cove/raw/curio.json:curio:cove:p011:front:3");
    const blight = printSourceIcon("extension/cove/raw/curio.json:curio:cove:p011:front:4");
    expect(card.rows[1]).toMatchObject({
      iconId: negative,
      printed: formatCurioPrintedRow("", negative),
      effect: { type: "drawQuirk", polarity: "negative", count: 1 },
    });
    expect(card.rows[2]).toMatchObject({
      iconId: blight,
      printed: formatCurioPrintedRow("1 · 3t", blight),
      effect: { type: "status", kind: "blight", amount: 1, duration: 3 },
    });
  });

  it("64 行均按核准图标生成效果，整卡保留印刷结算顺序", () => {
    const ready = built.cards.flatMap((card) => card.rows).filter((row) => row.effect !== null);
    expect(ready).toHaveLength(64);
    for (const card of built.cards)
      expect(planCurioEffects(card, false)).toEqual({
        status: "ready",
        effects: card.rows.map((row) => row.effect),
      });
  });

  it("来源、图标顺序或印刷数字漂移会失败", () => {
    const source = input();
    expect(() => buildCoveCurios({ ...source.raw, n_copies_total: 15 })).toThrow();
    expect(() =>
      buildCoveCurios({
        ...source.raw,
        cards: source.raw.cards.map((card, index) =>
          index === 0 ? { ...card, id: "curio:cove:p999" } : card,
        ),
      }),
    ).toThrow();
  });
});
