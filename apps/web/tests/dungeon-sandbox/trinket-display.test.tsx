import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { coreTrinkets } from "../../../../packages/data/src/core/trinkets/trinket-catalog";
import { ATTACK_TRINKET_RULES } from "../../../../packages/data/src/core/trinkets/attack-trinket-rules";
import { lookupTrinketHalfRule } from "../../src/shared/card-rule-catalog";
import { SemanticSegmentsLines } from "../../src/shared/semantic-icon-badge";

function display(id: string, face: "upright" | "inverted" = "upright") {
  const lines = lookupTrinketHalfRule(id, face)!.effectLines;
  const icons = lines.flatMap((line) =>
    line.flatMap((s) => (s.type === "icon" ? [s.icon.key] : [])),
  );
  const text = renderToStaticMarkup(<SemanticSegmentsLines lines={lines} />).replace(
    /<[^>]+>/g,
    "",
  );
  return { icons, text };
}

it("38 张饰品的正倒面只显示该面核准的姿态图标，已有图标不重复", () => {
  const rules = new Map(Object.entries(ATTACK_TRINKET_RULES));
  for (const card of coreTrinkets) {
    const rule = rules.get(card.id);
    for (const face of ["upright", "inverted"] as const) {
      const { icons, text } = display(card.id, face);
      const stance =
        face === "upright"
          ? rule && "stance" in rule && rule.stance
          : rule && "invertedNotInStance" in rule && rule.invertedNotInStance;
      expect(
        icons.filter((k) => k?.startsWith("stance_")),
        card.id + face,
      ).toEqual(stance ? ["stance_" + stance] : []);
      expect(text).not.toContain("未核实图标");
    }
  }
  expect(display("trinket:p013").text).toBe("[进攻站位] 时，精准 +2");
  expect(display("trinket:p005").text).toBe("侦察时不承受[压力]");
  expect(display("trinket:p005", "inverted").icons).toEqual(["light"]);
});

it("披风和护腕光照门槛显示在同一行，倒置护腕按相反方向判定", () => {
  expect(display("trinket:p019").text).toBe("[光照] ≥ 3 时，[闪避] +2");
  for (const [id, front, back] of [
    ["trinket:p021", "≤", "≥"],
    ["trinket:p026", "≥", "≤"],
  ] as const) {
    expect(display(id).text).toBe("[光照] " + front + " 3 时，暴击 +2");
    expect(display(id, "inverted").text).toBe("[光照] " + back + " 3 且技能命中时，不造成[伤害]");
  }
});
