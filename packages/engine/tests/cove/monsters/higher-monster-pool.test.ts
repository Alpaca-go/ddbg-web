import { it, expect } from "vitest";
import {
  coveLocalMonsterInstancesForLevel,
  coveLocalMonsterInstancesThrough,
} from "../../../src/cove/monsters/higher-monster-pool";

it("重复查询使用独立实例，不能改写原牌池、其他等级或战斗资格", () => {
  const expected = structuredClone(coveLocalMonsterInstancesThrough(3));
  for (const level of [1, 2, 3] as const) {
    const rows = coveLocalMonsterInstancesForLevel(level);
    Object.assign(rows[0]!, { combatReady: false, instanceId: "invalid", stanceSlots: 0 });
    rows.pop();
    expect(coveLocalMonsterInstancesThrough(3)).toEqual(expected);
  }
  expect(() => coveLocalMonsterInstancesForLevel(0 as 2)).toThrow();
});
