import { expect, it } from "vitest";
import {
  copyBattleCards,
  replayCatalog,
  validCard,
  withReplayCardValidation,
} from "../../../src/shared/core/card-validation";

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

it("只有同一次回放的同一张静态牌复用副本，临时修改的牌和嵌套回放相互隔离", () => {
  const cards = [
    { id: "A", rules: { cost: 1 } },
    { id: "B", rules: { cost: 1 } },
  ];
  const first = withReplayCardValidation(() => {
    const copy = copyBattleCards(cards);
    expect(copy).not.toBe(cards);
    expect(copy[0]?.rules).not.toBe(cards[0]?.rules);
    const variant = [cards[0]!, { ...cards[1]!, rules: { cost: 2 } }];
    const result = copyBattleCards(variant);
    expect(result).toEqual(variant);
    expect(result[0]).toBe(copy[0]);
    expect(result[1]).not.toBe(copy[1]);
    expect(withReplayCardValidation(() => copyBattleCards(cards))).not.toBe(copy);
    expect(copyBattleCards(cards)).toBe(copy);
    return copy;
  });
  first[0]!.rules.cost = 3;
  expect(cards[0]!.rules.cost).toBe(1);
  expect(withReplayCardValidation(() => copyBattleCards(cards))).toEqual(cards);
  expect(copyBattleCards(cards)[1]).not.toBe(copyBattleCards(cards)[1]);
});

it("静态目录索引只在本次同步回放成功验证后复用，不记忆失败或其他核验器的结果", () => {
  const catalog = [{ id: "A" }];
  let calls = 0;
  const index = replayCatalog((input: typeof catalog) => {
    calls++;
    return input[0]?.id === "A" ? new Set(input.map((c) => c.id)) : null;
  });
  const checkOther = replayCatalog((input: typeof catalog) => (input.length > 1 ? input : null));
  expect(() =>
    withReplayCardValidation(() => {
      const cached = index(catalog);
      expect(cached).toEqual(new Set(["A"]));
      expect(index(catalog)).toBe(cached);
      expect(checkOther(catalog)).toBeNull();
      expect(calls).toBe(1);
      expect(index([...catalog])).not.toBe(cached);
      throw new Error("取消");
    }),
  ).toThrow("取消");
  catalog[0]!.id = "B";
  expect(withReplayCardValidation(() => index(catalog))).toBeNull();
  expect(index(catalog)).toBeNull();
  expect(calls).toBe(4);
});
