import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cardContentPack } from "../../../src/shared/content-packs";
import { warrensCurioFileSchema } from "../../../src/shared/curios/curio";
import {
  loadNormalizedWarrensCurios,
  writeNormalizedWarrensCurios,
} from "../../../src/warrens/write";

const read = (file: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../../${file}`, import.meta.url), "utf8")) as unknown;

if (process.env.WRITE_NORMALIZED === "1") writeNormalizedWarrensCurios();

const built = loadNormalizedWarrensCurios();

describe("Warrens 十六张 Curio", () => {
  it("重建结果与提交的 normalized 文件一致", () => {
    expect(warrensCurioFileSchema.parse(read("normalized/extension/warrens/curio.json"))).toEqual(
      built,
    );
  });

  it("续审稿 64 行效果均已入库", () => {
    expect(built.cards).toHaveLength(16);
    for (const card of built.cards) {
      expect(cardContentPack(card)).toBe("warrens");
      expect(card.rows).toHaveLength(4);
      expect(card.rows.every((row) => row.effect !== null && row.reason === null)).toBe(true);
    }
  });
});
