import { expect, it } from "vitest";
import { loadNormalizedWealdLevelOneMonsters } from "../../../src/weald/write";

it("保留 Fungal Artillery Dodge 1 的人工更正", () => {
  const built = loadNormalizedWealdLevelOneMonsters();
  const artillery = built.monster_medium.cards.find((card) => card.name === "Fungal Artillery")!;
  expect("skills" in artillery && artillery.dodge).toBe(1);
});
