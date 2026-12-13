import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("virtual:battle-icon-labels", async () => {
  const { loadIconEffectsCatalog } =
    await import("../../../../packages/data/src/shared/dictionary/icon-effects");
  const catalog = loadIconEffectsCatalog();
  return {
    iconLabels: Object.fromEntries(catalog.entries.map((entry) => [entry.key, entry.display])),
    artIgnoreIconKeys: catalog.artIgnoreKeys,
  };
});

import { SkillCardText } from "./skill-card-text";

describe("SkillCardText 语义效果解释表展示", () => {
  it("按语义 key 展示规范中文名称与规则说明，忽略美术/排版标记，并保留未核实提示", () => {
    const html = renderToStaticMarkup(
      <SkillCardText
        name="Bulwark of Faith"
        level={3}
        lines={[
          [
            { type: "icon", icon: { key: "self_plate", naming: "confirmed" } },
            { type: "icon", icon: { key: "decor", naming: "decor" } },
            { type: "icon", icon: { key: "protection", naming: "confirmed" } },
            { type: "text", text: " 3t, " },
            { type: "icon", icon: { key: "light", naming: "confirmed" } },
            { type: "text", text: " +2, " },
            {
              type: "icon",
              icon: { iconId: "unverified-sample", key: null, naming: "unverified" },
            },
          ],
        ]}
      />,
    );

    expect(html).toContain("[防护]");
    expect(html).toContain("[光照]");
    expect(html).toContain("Protection — 减伤状态");
    expect(html).toContain("Light — 调整地牢光照等级");
    expect(html).not.toContain("self_plate");
    expect(html).not.toContain("文字底板");
    expect(html).not.toContain("decor");
    expect(html).toContain("[未核实:unverified-sample]");
  });
});
