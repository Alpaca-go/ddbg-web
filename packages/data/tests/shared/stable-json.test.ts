import { expect, it } from "vitest";
import { sameJsonValue } from "../../src/shared/stable-json";

it("嵌套对象忽略键序，效果顺序、字段、值与类型都必须相同", () => {
  const bleed = { amount: 1, duration: 2, kind: "bleed" };
  const stun = { kind: "stun", duration: 1 };
  const card = { slot: 2, effects: [bleed, stun] };
  expect(
    sameJsonValue(card, {
      effects: [{ kind: "bleed", duration: 2, amount: 1 }, stun],
      slot: 2,
    }),
  ).toBe(true);
  for (const changed of [
    { ...card, effects: [stun, bleed] },
    { ...card, effects: [bleed] },
    { ...card, effects: [{ ...bleed, amount: 2 }, stun] },
    { ...card, effects: [{ ...bleed, extra: true }, stun] },
    { ...card, slot: "2" },
    { effects: card.effects },
  ])
    expect(sameJsonValue(card, changed)).toBe(false);
});
