import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  loadNormalizedCoveDrownedCrewHigher,
  loadNormalizedCoveDrownedCrewI,
} from "../../../../src/cove/write";

describe("Cove Drowned Crew 发布目录", () => {
  it.each([
    ["drowned_crew_i.json", loadNormalizedCoveDrownedCrewI],
    ["drowned_crew_higher.json", loadNormalizedCoveDrownedCrewHigher],
  ] as const)("Drowned Crew 发布目录 %s 与重建结果一致", (filename, load) => {
    const file = new URL(`../../../../normalized/extension/cove/${filename}`, import.meta.url);
    expect(JSON.parse(readFileSync(file, "utf8"))).toEqual(load());
  });
});
