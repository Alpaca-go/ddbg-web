import { afterEach, expect, it, vi } from "vitest";
import {
  newExpeditionPlan,
  parseSeedInput,
} from "../../src/dungeon-sandbox/quest-setup/expedition-settings";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("每个正式新局只生成一次 32 位种子，指定种子与沙盒不消耗随机值", () => {
  const numbers = [0xffffffff, 0, 47];
  const draw = vi.fn((target: Uint32Array) => {
    target[0] = numbers.shift()!;
    return target;
  });
  vi.stubGlobal("crypto", { getRandomValues: draw });
  expect(newExpeditionPlan("?seed=0", false).seedText).toBe("0");
  expect(newExpeditionPlan("?seed=4294967295", false).seedText).toBe("4294967295");
  expect(newExpeditionPlan("?view=quest-sandbox", true).seedText).toBe("1");
  expect(newExpeditionPlan("?seed=15", true).seedText).toBe("15");
  expect(draw).not.toHaveBeenCalled();
  expect(newExpeditionPlan("", false).seedText).toBe("4294967295");
  expect(newExpeditionPlan("?phase=3&play=1", false).seedText).toBe("0");
  expect(newExpeditionPlan("?seed=", false).seedText).toBe("47");
  expect(draw).toHaveBeenCalledTimes(3);
});

it.each(["-1", "4294967296", "1.5", "NaN"])("错误的种子 %s 等待更正", (raw) => {
  expect(parseSeedInput(raw)).toBeNull();
  expect(newExpeditionPlan("?seed=" + raw, false).seedText).toBe("");
});
