import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ICON_EFFECT_ENTRIES } from "./icon-catalog";
import { groupIconEntriesForReference, RulesReferenceDrawer } from "./rules-reference-drawer";

describe("RulesReferenceDrawer", () => {
  it("groups every Table A icon entry without dropping any key", () => {
    const groups = groupIconEntriesForReference(ICON_EFFECT_ENTRIES);
    const total = groups.reduce((acc, g) => acc + g.items.length, 0);
    expect(total).toBe(ICON_EFFECT_ENTRIES.length);
    expect(groups.map((g) => g.id)).toEqual(["statuses", "combat", "exploration", "stats"]);
  });

  it("renders nothing when closed and all four reference groups when open", () => {
    expect(renderToStaticMarkup(<RulesReferenceDrawer open={false} onClose={() => {}} />)).toBe("");

    const html = renderToStaticMarkup(<RulesReferenceDrawer open onClose={() => {}} />);
    expect(html).toContain('data-testid="rules-reference-drawer"');
    expect(html).toContain('data-testid="rules-reference-group-statuses"');
    expect(html).toContain('data-testid="rules-reference-group-combat"');
    expect(html).toContain('data-testid="rules-reference-group-exploration"');
    expect(html).toContain('data-testid="rules-reference-group-stats"');
    expect(html).toContain("流血");
    expect(html).toContain("Bleed");
    expect(html).toContain("火把");
    expect(html).toContain("进攻站位");
  });
});
