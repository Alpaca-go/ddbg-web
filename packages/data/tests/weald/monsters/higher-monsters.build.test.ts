import { mkdtempDisposableSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { writeNormalizedWealdHigherMonsters } from "../../../src/weald/write";

const published = new URL(
  "../../../normalized/extension/weald/higher_monsters.json",
  import.meta.url,
);

it("R-263 独立目录重建逐字节一致", () => {
  using output = mkdtempDisposableSync(path.join(tmpdir(), "weald-higher-monsters-"));
  writeNormalizedWealdHigherMonsters(output.path);
  expect(readFileSync(path.join(output.path, "higher_monsters.json"), "utf8")).toBe(
    readFileSync(published, "utf8"),
  );
});
