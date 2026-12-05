import { expect, it } from "vitest";
import { basicQuests } from "../../../src/shared/quests/basic-quests";

it("p004 登记 R-248 monsterDrawScope", () => {
  const purge = basicQuests.find((q) => q.id === "quest:weald:p004")!;
  expect("monsterDrawScope" in purge ? purge.monsterDrawScope : undefined).toBe("wealdLocalOnly");
});
