import { expect, it } from "vitest";
import approvedMonsters from "../../../packages/data/src/core/monsters/approved-monster-catalog";
import approvedRuins from "../../../packages/data/src/core/tiles/approved-ruins-catalog";
import approvedTrinkets from "../../../packages/data/src/core/trinkets/approved-trinket-catalog";
import { coreTrinkets } from "../../../packages/data/src/core/trinkets/trinket-catalog";
import { normalizedCatalogPlugin } from "../battle-data-plugin";

it("正式构建仅固化三个核准目录，内容和字段顺序与本地核验完全相同", () => {
  const load = normalizedCatalogPlugin().load as (id: string) => string | null;
  const dir = "/packages/data/src/core/";
  for (const [name, expected] of [
    ["tiles/approved-ruins-catalog", approvedRuins],
    ["trinkets/approved-trinket-catalog", approvedTrinkets],
    ["monsters/approved-monster-catalog", approvedMonsters],
  ] as const) {
    const output = load(dir + name + ".ts");
    expect(output).toContain("export default ");
    const restored = new Function(output!.replace("export default ", "return "))();
    expect(JSON.stringify(restored)).toBe(JSON.stringify(expected));
  }
  expect(load(dir + "tiles/room-tile.ts")).toBeNull();
  expect(load(dir + "monsters/verified-monster-entry.ts")).toBeNull();
  expect(load("/other/tiles/approved-ruins-catalog.ts")).toBeNull();
  expect(coreTrinkets).toHaveLength(38);
  expect(Object.isFrozen(coreTrinkets)).toBe(true);
  expect(Object.isFrozen(coreTrinkets[0]?.upright_half)).toBe(true);
});
