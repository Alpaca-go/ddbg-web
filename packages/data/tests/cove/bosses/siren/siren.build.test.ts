import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  loadNormalizedCoveSirenHigher,
  loadNormalizedCoveSirenI,
} from "../../../../src/cove/write";

describe("Cove Siren 发布目录", () => {
  it.each([
    ["siren_i.json", loadNormalizedCoveSirenI],
    ["siren_higher.json", loadNormalizedCoveSirenHigher],
  ] as const)("Siren 发布目录 %s 与重建结果一致", (filename, load) => {
    const file = new URL(`../../../../normalized/extension/cove/${filename}`, import.meta.url);
    expect(JSON.parse(readFileSync(file, "utf8"))).toEqual(load());
  });
});
