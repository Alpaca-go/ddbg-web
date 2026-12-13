import { expect, it } from "vitest";
import { validCard, withReplayCardValidation } from "../../../src/shared/core/card-validation";

it("卡面校验只在本次同步回放中复用，换卡、换校验规则和异常退出后均重新核对", () => {
  const card = { valid: true };
  let calls = 0;
  const schema = {
    safeParse(input: unknown) {
      calls++;
      return { success: input === card && card.valid };
    },
  };
  expect(() =>
    withReplayCardValidation(() => {
      expect(validCard(schema, card)).toBe(true);
      expect(validCard(schema, card)).toBe(true);
      expect(calls).toBe(1);
      expect(validCard(schema, { ...card })).toBe(false);
      expect(validCard({ safeParse: () => ({ success: false }) }, card)).toBe(false);
      throw new Error("回放中断");
    }),
  ).toThrow("回放中断");
  card.valid = false;
  expect(validCard(schema, card)).toBe(false);
  expect(withReplayCardValidation(() => validCard(schema, card))).toBe(false);
});
