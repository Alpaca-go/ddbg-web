import { expect, it } from "vitest";
import { applyHealSupport } from "../../../src/core/heroes/hero-heal-support.build";
import { applyBuffGuard } from "../../../src/core/heroes/hero-buff-guard.build";
import { applyHeroControl } from "../../../src/core/heroes/hero-control.build";
import { loadNormalizedCorebox } from "../../../src/core/write";

const { cards } = loadNormalizedCorebox().hero_skill;
const bulwark = cards.find(({ id }) => id === "hero_skill:core:h01:p010")!;
const confirmedEffect = bulwark.effect_lines[1]!;

it.each([
  ["hero_skill:core:h01:p013", applyHealSupport],
  ["hero_skill:core:h01:p010", applyBuffGuard],
  ["hero_skill:core:h02:p028", applyHeroControl],
] as const)("%s 拒绝没有逐卡核验的效果行", (id, build) => {
  const changed = cards.map((card) =>
    card.id === id ? { ...card, effect_lines: [...card.effect_lines, confirmedEffect] } : card,
  );
  expect(() => build(changed)).toThrow(new RegExp(id + ".*R-048"));
});
