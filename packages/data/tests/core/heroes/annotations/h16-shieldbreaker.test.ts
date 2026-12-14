import { expect, it } from "vitest";
import { loadNormalizedCorebox } from "../../../../src/core/write";
import { lineSignature } from "../../../../src/core/heroes/annotations/shared";
import { resolveGlyphEffect } from "../../../../src/shared/dictionary/glyph-map";

it("Shieldbreaker 高等级逐卡覆盖签名", () => {
  const data = loadNormalizedCorebox();
  const cases: Array<{ id: string; line: number; sig: string }> = [
    { id: "hero_skill:weald:h16:p317", line: 0, sig: "{self_effects} Self {shuffle} Pull 1" },
    { id: "hero_skill:weald:h16:p319", line: 0, sig: "{self_effects} Self {shuffle} Pull 1" },
    { id: "hero_skill:weald:h16:p320", line: 1, sig: "Ignores {guard}" },
    { id: "hero_skill:weald:h16:p323", line: 0, sig: "{self_effects} Self {shuffle} Push 1" },
    { id: "hero_skill:weald:h16:p326", line: 1, sig: "{target_effects}{debuff} 2t" },
    { id: "hero_skill:weald:h16:p331", line: 0, sig: "{target_effects}{damage}+2vs{mark}" },
    { id: "hero_skill:weald:h16:p331", line: 1, sig: "{target_effects} 2 {blight} 2t" },
    { id: "hero_skill:weald:h16:p335", line: 1, sig: "{self_effects} Self {protection} 3t" },
    { id: "hero_skill:weald:h16:p335", line: 2, sig: "{self_effects} Self {shuffle} Pull 1" },
    { id: "hero_skill:weald:h16:p336", line: 2, sig: "{target_effects}{protection} 2t" },
  ];
  for (const { id, line, sig } of cases) {
    const card = data.hero_skill.cards.find((c) => c.id === id)!;
    expect(lineSignature(card.effect_lines[line]!)).toBe(sig);
  }
  const impale = data.hero_skill.cards.find((c) => c.id === "hero_skill:weald:h16:p325")!;
  expect(
    impale.stats_line?.filter((s) => s.type === "icon" && s.icon.key === "target_monster"),
  ).toHaveLength(4);
  expect(
    impale.stats_line?.filter((s) => {
      if (s.type !== "icon") return false;
      const resolved = resolveGlyphEffect(s.icon.iconId);
      return resolved.kind === "semantic" && resolved.effect.key === "target_hero";
    }),
  ).toHaveLength(0);
});
