import { expect, it } from "vitest";
import { loadNormalizedCorebox } from "../../../../src/core/write";
import { lineSignature } from "../../../../src/core/heroes/annotations/shared";

it("Warrens Antiquarian 高等级逐卡覆盖签名", () => {
  const data = loadNormalizedCorebox();
  const cases: Array<{ id: string; line: number; sig: string }> = [
    { id: "hero_skill:warrens:h15:p302", line: 0, sig: "{range} Self" },
    {
      id: "hero_skill:warrens:h15:p302",
      line: 1,
      sig: "{self_effects} Self {buff} 3t, {shuffle} Push 2",
    },
    { id: "hero_skill:warrens:h15:p305", line: 0, sig: "{target_effects} {stun} 1t, {debuff} 2t" },
    { id: "hero_skill:warrens:h15:p308", line: 0, sig: "{self_effects} Self {heal} 2" },
    { id: "hero_skill:warrens:h15:p311", line: 1, sig: "{target_effects} {buff} 3t" },
    {
      id: "hero_skill:warrens:h15:p298",
      line: 0,
      sig: "{target_effects} 2 {blight} 2t, {debuff} 1t",
    },
    { id: "hero_skill:warrens:h15:p301", line: 0, sig: "{range} Self" },
    { id: "hero_skill:warrens:h15:p304", line: 0, sig: "{target_effects} {stun} 1t, {debuff} 1t" },
    { id: "hero_skill:warrens:h15:p307", line: 0, sig: "{self_effects} Self {heal} 1" },
    { id: "hero_skill:warrens:h15:p310", line: 1, sig: "{target_effects} {buff} 2t" },
    {
      id: "hero_skill:warrens:h15:p313",
      line: 1,
      sig: "{target_effects} {guard} 2t, {protection} 2t, {mark} 3t",
    },
    {
      id: "hero_skill:warrens:h15:p314",
      line: 1,
      sig: "{target_effects} {guard} 3t, {protection} 2t, {mark} 2t",
    },
  ];
  for (const { id, line, sig } of cases) {
    const card = data.hero_skill.cards.find((c) => c.id === id)!;
    expect(lineSignature(card.effect_lines[line]!)).toBe(sig);
  }
  const fortify = data.hero_skill.cards.find((c) => c.id === "hero_skill:warrens:h15:p308")!;
  expect(fortify.stats_line?.some((s) => s.type === "icon" && s.icon.key === "heal")).toBe(true);
  expect(
    fortify.stats_line?.some(
      (s) => s.type === "icon" && s.icon.key === "damage_or_heal_combined_marker",
    ),
  ).toBe(false);
});
