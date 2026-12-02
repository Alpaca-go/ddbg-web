import { expect, it } from "vitest";
import { applyHealSupport } from "../../../src/core/heroes/hero-heal-support.build";
import { applyBuffGuard } from "../../../src/core/heroes/hero-buff-guard.build";
import { applyHeroControl } from "../../../src/core/heroes/hero-control.build";
import { applyHeroSpecial } from "../../../src/core/heroes/hero-special.build";
import { loadNormalizedCorebox } from "../../../src/core/write";

const { cards } = loadNormalizedCorebox().hero_skill;
const bulwark = cards.find(({ id }) => id === "hero_skill:core:h01:p010")!;
const confirmedEffect = bulwark.effect_lines[1]!;

it.each([
  ["hero_skill:core:h01:p013", applyHealSupport],
  ["hero_skill:core:h01:p010", applyBuffGuard],
  ["hero_skill:core:h02:p028", applyHeroControl],
  ["hero_skill:core:h08:p166", applyHeroSpecial],
  ["hero_skill:core:h11:p220", applyHeroSpecial],
  ["hero_skill:cove:h13:p271", applyHeroSpecial],
] as const)("%s 拒绝没有逐卡核验的效果行", (id, build) => {
  const changed = cards.map((card) =>
    card.id === id ? { ...card, effect_lines: [...card.effect_lines, confirmedEffect] } : card,
  );
  expect(() => build(changed)).toThrow(new RegExp(id + ".*(特殊结算规则|未经核验|效果|不符)"));
});

it("双面变身拒绝背面版式中增加的未核效果", () => {
  const id = "hero_skill:core:h11:p220";
  const changed = cards.map((card) => {
    if (card.id !== id || !("back_face_skill" in card)) return card;
    const back = card.back_face_skill;
    return {
      ...card,
      back_face_skill: {
        ...back,
        lines: [...back.lines.slice(0, 2), confirmedEffect, ...back.lines.slice(2)],
      },
    };
  });
  expect(() => applyHeroSpecial(changed)).toThrow(
    new RegExp(id + ".*(特殊结算规则|未经核验|效果|不符)"),
  );
});
