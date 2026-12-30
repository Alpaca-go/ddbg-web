import { expect, it } from "vitest";
import { completeCardPartition } from "../../../src/shared/core/card-partition";

it("已发、弃牌、陈列、待入手和牌堆各占唯一位置，未洗牌时只隐含剩余牌", () => {
  const ids = new Set(["a", "b", "c", "d", "e"]);
  const assigned = [["a"], ["b"], ["c"]];
  expect(completeCardPartition(ids, ["d"], assigned, "e")).toBe(true);
  expect(completeCardPartition(ids, ["d"], assigned, "a")).toBe(false);
  expect(completeCardPartition(ids, ["d"], assigned)).toBe(false);
  expect(completeCardPartition(ids, ["e", "d"], assigned)).toBe(true);
  expect(completeCardPartition(ids, ["d", "x"], assigned)).toBe(false);
  expect(completeCardPartition(ids, ["d", "d"], assigned)).toBe(false);
  expect(completeCardPartition(ids, null, assigned)).toBe(true);
  expect(completeCardPartition(ids, null, assigned, "d")).toBe(false);
  expect(completeCardPartition(ids, null, [["x"]])).toBe(false);
  expect(completeCardPartition(ids, undefined, [["a"], ["a"]])).toBe(false);
  expect(completeCardPartition(ids, [], [["a", "b", "c", "d", "e"]])).toBe(true);
});
