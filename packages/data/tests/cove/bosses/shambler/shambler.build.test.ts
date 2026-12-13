import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  loadNormalizedCoveShamblerHigher,
  loadNormalizedCoveShamblerI,
} from "../../../../src/cove/write";

describe("Cove Shambler 发布目录", () => {
  it.each([
    ["shambler_i.json", loadNormalizedCoveShamblerI],
    ["shambler_higher.json", loadNormalizedCoveShamblerHigher],
  ] as const)("Shambler 发布目录 %s 与重建结果一致", (filename, load) => {
    const file = new URL(`../../../../normalized/extension/cove/${filename}`, import.meta.url);
    expect(JSON.parse(readFileSync(file, "utf8"))).toEqual(load());
  });
});
